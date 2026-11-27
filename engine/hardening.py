from phase5 import *
import phase5 as p5
from itertools import product
M=joblib.load(P/'models.joblib')
INPUT=RAW[:-2]
def predict(d):
    d=d.copy()
    for t,b in zip(TARGETS,BASE):
        a,r=M['models'][t]; d['pure_ml_'+t]=clip(a.predict(d[RAW])); d['hybrid_'+t]=clip(d[b]+r.predict(d[FEATURES])); d['physics_'+t]=d[b]
    d['score']=M['classifier'].predict_proba(d[FEATURES])[:,1]; return d

def matrices(d,bounds):
    d=d.copy(); d['option']=pd.Categorical(d.option,OPT,ordered=True); d=d.sort_values(['scenario_id','option']); assert d.groupby('scenario_id',observed=True).size().eq(4).all()
    mat=lambda c:d[c].to_numpy().reshape(-1,4)
    b=d.iloc[::4].reset_index(drop=True); b['support']=np.logical_and.reduce([(b[k]>=v[0]-1e-8)&(b[k]<=v[1]+1e-8) for k,v in bounds.items()]); c=mat('cost'); f=mat('fuel'); truth=4*mat('blocked')+c; costs={k:4*mat(k+'_blocked')+c for k in ['physics','pure_ml','hybrid']}; opts={k:v.argmin(1) for k,v in costs.items()}; return b,mat,c,f,truth,costs,opts,np.arange(len(b))

def gate(w,m,a,enabled=True):
    b,mat,c,f,truth,cost,o,i=w; ph=o['physics']; ml=o['pure_ml']; hy=o['hybrid']; change=(ml==hy)&(ml!=ph)&b.support.to_numpy()&(cost['pure_ml'][i,ph]-cost['pure_ml'][i,ml]>=m)&(cost['hybrid'][i,ph]-cost['hybrid'][i,ml]>=m)&(cost['physics'][i,ml]-cost['physics'][i,ph]<=a); return np.where(change&enabled,ml,ph)

def lock(d,bounds):
    w=matrices(d,bounds); b,mat,c,f,truth,cost,o,i=w; ph=o['physics']; rows=[]
    for m,a in product([0,.25,.5,1,2],[0,.25,.5,1,2,4]):
        z=gate(w,m,a); delta=truth[i,z]-truth[i,ph]; rows.append(dict(margin=m,allow=a,switched=int((z!=ph).sum()),mean_delta=float(delta.mean()),worse=float((delta>1e-8).mean()),eligible=bool(delta.mean()<0 and (delta>1e-8).mean()<=.05)))
    g=pd.DataFrame(rows); g.to_csv(P/'gate_validation.csv',index=False); e=g[g.eligible].sort_values(['mean_delta','worse','switched']); r={'enabled':False,'margin':0.,'allow':0.} if e.empty else {'enabled':True,'margin':float(e.iloc[0].margin),'allow':float(e.iloc[0].allow)}
    y=b.risk4.to_numpy().astype(bool); pa=((b.physics_full<b.physics_release)&(b.physics_full<=4)).to_numpy(); basef=(pa&~y).sum()/(~y).sum(); rows=[]
    for q in np.r_[np.linspace(0,1,101),1.01]:
        al=pa|((b.score.to_numpy()>=q)&b.support.to_numpy()); tp=(al&y).sum(); fp=(al&~y).sum(); rows.append(dict(q=float(q),tp=int(tp),fp=int(fp),fpr=float(fp/(~y).sum()),eligible=bool(fp/(~y).sum()<=basef+.005)))
    a=pd.DataFrame(rows); a.to_csv(P/'alarm_gate_validation.csv',index=False); r['rescue_threshold']=float(a[a.eligible].sort_values(['tp','fp','q'],ascending=[False,True,False]).iloc[0].q); r['balanced_threshold']=float(pd.read_csv(P/'matched_fpr_classifier.csv').threshold.iloc[0]); r['bounds']=bounds; r['residual90']={k:float(np.quantile(np.abs(d[k]-d['physics_'+k]),.9,method='higher')) for k in TARGETS}; (P/'locked_policy.json').write_text(json.dumps(r,indent=2)); return r

def alt_sim(rate,wind,wave,cap,fill,eta,wl,hl,trate,booked,setup,adv,res):
    n=len(cap); cap=cap+res; inv=np.minimum(fill,cap); initial=inv.copy(); blocked=np.zeros(n); ti=np.zeros(n); to=np.zeros(n); full=np.full(n,H,dtype=float); release=full.copy(); cum=np.zeros(n); consec=np.zeros(n); remaining=booked.copy(); first=np.zeros(n,bool); start=5+(eta*1.7)%8; end=start+1.5+(eta%1)
    for k in range(N):
        t=k*DT; q=rate[:,k]*DT; hit=(full==H)&(cum+q>=cap-initial)&(q>0); full[hit]=np.minimum(H,t+DT*np.maximum(0,cap[hit]-initial[hit]-cum[hit])/q[hit]); cum+=q
        accepted=np.minimum(q,np.maximum(0,cap-inv)); inv+=accepted; ti+=accepted; blocked+=np.divide(q-accepted,rate[:,k],out=np.zeros(n),where=rate[:,k]>1e-9)
        ok=(t>=np.maximum(0,eta-adv))&(wind[:,k]<=wl)&(wave[:,k]<=hl)&~((t>=start)&(t<end)); consec=np.where(ok,consec+DT,0.); factor=np.clip(1-.5*np.maximum(wind[:,k]/wl,wave[:,k]/hl),.35,1)
        allowed=ok&(consec>=setup)&(remaining>1e-9); out=np.where(allowed,np.minimum(np.minimum(inv,trate*factor*DT),remaining),0.); new=(out>1e-9)&~first; release[new]=t+DT; first|=new; inv-=out; remaining-=out; to+=out
        assert np.max(np.abs(initial+ti-to-inv))<1e-7 and np.all(inv<=cap+1e-8) and np.all(inv>=-1e-8)
    return full,release,blocked,to

def generate_alt(ids,n,seed):
    calls=0
    def switch(*a,**kw):
        nonlocal calls; calls+=1; return (alt_sim if calls%2 else sim)(*a,**kw)
    p5.sim=switch
    try: d=p5.generate('structural',ids,n,seed,True)
    finally:p5.sim=sim
    assert calls==8; return d

def evaluate(d,r):
    w=matrices(d,r['bounds']); b,mat,c,f,truth,cost,o,i=w; ph=o['physics']; sel={**o,'baseline':np.zeros(len(b),int),'oracle':truth.argmin(1),'guarded':gate(w,r['margin'],r['allow'],r['enabled'])}; y=b.risk4.to_numpy().astype(bool); pa=((b.physics_full<b.physics_release)&(b.physics_full<=4)).to_numpy(); score=b.score.to_numpy(); inside=b.support.to_numpy(); alerts={'physics':pa,'AI_balanced':score>=r['balanced_threshold'],'AI_sensitive':score>=.05,'guarded_OR':pa|((score>=r['rescue_threshold'])&inside),'threshold80':b.fill.to_numpy()/b.cap.to_numpy()>=.8}; alarms=[]; dec=[]; records=[]; reg=[]; bands=[]; s=d.split.iloc[0]
    for k,a in alerts.items():
        tp=int((a&y).sum()); fp=int((a&~y).sum()); fn=int((~a&y).sum()); tn=int((~a&~y).sum()); alarms.append(dict(split=s,policy=k,n=len(b),tp=tp,fp=fp,fn=fn,tn=tn,recall=tp/(tp+fn),fpr=fp/(fp+tn)))
    for k,z in sel.items():
        diff=truth[i,z]-truth[:,0]; vs=truth[i,z]-truth[i,ph]; dh=mat('blocked')[i,z]-mat('blocked')[:,0]; co2=2.7*(60*dh+f[i,z]-f[:,0]); regret=truth[i,z]-truth.min(1); assert regret.min()>=-1e-8
        dec.append(dict(split=s,policy=k,n=len(b),mean_saving_million=-diff.mean(),mean_blocked_reduction_h=-dh.mean(),mean_co2_reduction_kg=-co2.mean(),worse_baseline=int((diff>1e-8).sum()),worse_physics=int((vs>1e-8).sum()),better_physics=int((vs<-1e-8).sum()),mean_delta_vs_physics_million=vs.mean(),p95_regret_million=np.quantile(regret,.95),mean_regret_million=regret.mean(),switched_vs_physics=int((z!=ph).sum()),supported=int(inside.sum())))
        records.append(pd.DataFrame(dict(split=s,scenario_id=b.scenario_id,origin_id=b.origin_id,policy=k,option=np.array(OPT)[z],delta_cost_million=diff,delta_vs_physics_million=vs,delta_co2_kg=co2,delta_blocked_h=dh,regret_million=regret,in_support=inside,actual_hsse='unknown',actual_decision='HOLD')))
    for target in TARGETS:
        for model in ['physics','pure_ml','hybrid']:
            err=d[model+'_'+target]-d[target]; reg.append(dict(split=s,target=target,model=model,n=len(d),MAE=float(np.abs(err).mean()),RMSE=float(np.sqrt(np.mean(err**2)))))
        q=r['residual90'][target]; bands.append(dict(split=s,target=target,half_width_h=q,coverage=float((np.abs(d['physics_'+target]-d[target])<=q+1e-9).mean())))
    return [pd.DataFrame(x) for x in (alarms,dec,reg,bands)]+[pd.concat(records)]

def main():
    source=P.parent/'IDEAS_Geotechnical_Phase5'/'synthetic_dataset.csv.gz'
    if source.exists():
        src=pd.read_csv(source); tr=src[src.split=='train']; val=src[src.split=='validation']
    else:
        tr=generate('train',[f'F15-{i:02}' for i in range(1,8)],20000,100); val=generate('validation',[f'F15-{i:02}' for i in range(13,16)],4000,101)
    assert len(tr)==80000 and len(val)==16000
    bounds={k:[float(tr[k].min()),float(tr[k].max())] for k in INPUT}; v=predict(val); r=lock(v,bounds); print('LOCKED',{k:x for k,x in r.items() if k!='bounds'},flush=True); ids=[f'F1C-{i:02}' for i in range(16,29)]; results=[evaluate(v,r)]
    for name,seed,stress in [('fresh',20261127,False),('stress_new',20261128,True),('structural',20261129,True)]:
        d=generate_alt(ids,4000,seed) if name=='structural' else generate(name,ids,4000,seed,stress); assert d.scenario_id.nunique()==4000 and not d.duplicated(['scenario_id','option']).any(); results.append(evaluate(predict(d),r)); print('finished',name,flush=True)
    for j,name in enumerate(['alarm_validation','decision_validation','regression_validation','interval_coverage','policy_handoff']):
        df=pd.concat([r[j] for r in results],ignore_index=True); df.to_csv(P/(name+('.csv.gz' if j==4 else '.csv')),index=False)
if __name__=='__main__':main()
