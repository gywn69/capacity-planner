"""Physics-informed synthetic experiment; no actual operating recommendations."""
from pathlib import Path
import json,time
import numpy as np
import pandas as pd
import joblib
from sklearn.metrics import mean_absolute_error as mae, mean_squared_error as mse, average_precision_score, brier_score_loss
from sklearn.ensemble import RandomForestRegressor
from lightgbm import LGBMRegressor,LGBMClassifier
from xgboost import XGBRegressor
P=Path(__file__).resolve().parent
H=24; DT=.25; N=96; OPT=['baseline','advance_2h','reserve_2m3','combined']; ADV=[0,2,0,2]; RES=[0,0,2,2]; COST=[0,.5,1.2,1.7]; FUEL=[0,15,20,35]
RAW='diam rop age load wash bulk route cap fill rate rate_prev eta wind wave wind_slope wave_slope wind_limit wave_limit transfer_rate booked advance reserve'.split(); BASE=['physics_full','physics_release','physics_blocked']; FEATURES=RAW+BASE; TARGETS=['full','release','blocked']

def sim(rate,wind,wave,cap,fill,eta,wl,hl,trate,booked,setup,adv,res):
    n=len(cap); cap=cap+res; inv=np.minimum(fill,cap); initial=inv.copy(); blocked=np.zeros(n); total_in=np.zeros(n); total_out=np.zeros(n); full=np.full(n,24.); release=full.copy(); cum=np.zeros(n); consec=np.zeros(n); remaining=booked.copy(); first=np.zeros(n,dtype=bool)
    for k in range(N):
        t=k*DT; q=rate[:,k]*DT
        hit=(full==H)&(cum+q>=cap-initial)&(q>0); full[hit]=np.minimum(H,t+DT*np.maximum(0,cap[hit]-initial[hit]-cum[hit])/q[hit]); cum+=q
        ok=(t>=np.maximum(0,eta-adv))&(wind[:,k]<=wl)&(wave[:,k]<=hl); consec=np.where(ok,consec+DT,0.)
        allowed=ok&(consec>=setup)&(remaining>1e-9); out=np.where(allowed,np.minimum(np.minimum(inv,trate*DT),remaining),0.); new=(out>1e-9)&~first; release[new]=t+DT; first|=new; inv-=out; remaining-=out; total_out+=out
        accepted=np.minimum(q,np.maximum(0,cap-inv)); inv+=accepted; total_in+=accepted; blocked+=np.divide(q-accepted,rate[:,k],out=np.zeros(n),where=rate[:,k]>1e-9)
        assert np.max(np.abs(initial+total_in-total_out-inv))<1e-7 and np.all(inv<=cap+1e-8)
    return full,release,blocked,total_out

def generate(split,ids,n,seed,stress=False):
    rng=np.random.default_rng(seed); O=pd.read_csv(P/'origins.csv').set_index('origin_id'); W=pd.read_csv(P/'metocean_input.csv'); W.time_utc=pd.to_datetime(W.time_utc,utc=True)
    sampled=rng.choice(ids,n); o=O.loc[sampled].reset_index(); wind=np.empty((n,27)); wave=wind.copy()
    for id in ids:
        row=O.loc[id]; g=W[W.case_id==row.case_id].sort_values('time_utc').reset_index(drop=True); j=np.flatnonzero(g.time_utc==pd.Timestamp(row.time_utc))[0]; mask=sampled==id; wind[mask]=g.wind10_ms.iloc[j-3:j+24].to_numpy(); wave[mask]=g.hs_m.iloc[j-3:j+24].to_numpy()
    wind=np.maximum(.1,wind+rng.uniform(-3,7,(n,1))); wave=np.maximum(.1,wave+rng.uniform(-.7,1.6,(n,1))); wn=wind[:,3]; hn=wave[:,3]; ws=(wn-wind[:,0])/3; hs=(hn-wave[:,0])/3
    def noise(scale):
        a=np.zeros((n,24)); e=rng.normal(0,scale,(n,24))
        for k in range(1,24):a[:,k]=.8*a[:,k-1]+e[:,k]
        return a
    ww=np.repeat(np.maximum(.1,wind[:,3:]+noise(1.1 if stress else .55)),4,axis=1); hh=np.repeat(np.maximum(.1,wave[:,3:]+noise(.24 if stress else .12)),4,axis=1); t=np.arange(N)*DT; damp=4*(1-np.exp(-np.floor(t)/4)); pw=np.maximum(.1,wn[:,None]+ws[:,None]*damp); ph=np.maximum(.1,hn[:,None]+hs[:,None]*damp)
    diam=rng.choice([12.25,17.5],n); rop=np.clip(o.nominal_rop.to_numpy()*rng.uniform(.45,2,n),3,50); load=rng.uniform(.18,1,n); wash=rng.uniform(1,1.3,n); bulk=rng.uniform(1,1.6,n); route=rng.uniform(.5,1,n); q=np.pi*(diam*.0254)**2/4*rop*load*wash*bulk*route
    current=q*rng.lognormal(0,.25 if stress else .14,n); previous=current*rng.uniform(.65,1.3,n); obs=np.maximum(.01,current*rng.normal(1,.15 if stress else .07,n)); prev=np.maximum(.01,previous*rng.normal(1,.12,n)); change=rng.uniform(1,9,n); m=rng.uniform(.35,2.2,n) if stress else rng.uniform(.6,1.5,n); change2=rng.uniform(11,19,n); m2=rng.uniform(.4,1.65,n)
    regime=np.where(t[None,:]>=change[:,None],m[:,None],1)*np.where(t[None,:]>=change2[:,None],m2[:,None],1); lag=rng.uniform(0,1.5,n); idx=np.maximum(0,np.arange(N)[None,:]-np.rint(lag/DT).astype(int)[:,None]); rate=current[:,None]*np.take_along_axis(regime,idx,axis=1); blend=np.clip(t[None,:]/np.maximum(lag[:,None],.001),0,1); rate=rate*blend+previous[:,None]*(1-blend); rate*=np.maximum(.1,1+np.repeat(noise(.12 if stress else .06),4,axis=1))
    nom=rng.uniform(8,18,n); cap=nom*(rng.uniform(.72,1.12,n) if stress else rng.uniform(.9,1.1,n)); fill=cap*rng.uniform(.1,.85,n); fo=np.clip(fill+rng.normal(0,.75 if stress else .3,n),0,nom*.98); eta=rng.uniform(2,12,n); te=np.maximum(0,eta+rng.normal(0,2 if stress else .8,n)); wl=rng.choice([12.,15.],n); hl=np.where(wl==12,3.,4.); tr=rng.uniform(2,6,n); at=tr*(rng.uniform(.45,1.3,n) if stress else rng.uniform(.8,1.2,n)); booked=rng.uniform(.5,1.2,n)*nom; setup=rng.uniform(1.5,3.5,n) if stress else rng.uniform(.75,2,n)
    frames=[]
    for k,opt in enumerate(OPT):
        truth=sim(rate,ww,hh,cap,fill,te,wl,hl,at,booked,setup,ADV[k],RES[k]); base=sim(np.repeat(obs[:,None],N,axis=1),pw,ph,nom,fo,eta,wl,hl,tr,booked,np.full(n,1.5),ADV[k],RES[k]);
        f=pd.DataFrame(dict(split=split,scenario_id=[f'{split}-{i:06}' for i in range(n)],origin_id=sampled,case_id=o.case_id,origin_time=o.time_utc,option=opt,diam=diam,rop=rop,age=o.prior_age_h,load=load,wash=wash,bulk=bulk,route=route,cap=nom,fill=fo,rate=obs,rate_prev=prev,eta=eta,wind=wn,wave=hn,wind_slope=ws,wave_slope=hs,wind_limit=wl,wave_limit=hl,transfer_rate=tr,booked=booked,advance=ADV[k],reserve=RES[k],physics_full=base[0],physics_release=base[1],physics_blocked=base[2],full=truth[0],release=truth[1],blocked=truth[2],transferred=truth[3],cost=COST[k],fuel=FUEL[k],actual_hsse='unknown',actual_decision='HOLD')); f['risk4']=((f.full<f.release)&(f.full<=4)).astype(int); frames.append(f)
    return pd.concat(frames,ignore_index=True)

def candidates():return {'LightGBM':LGBMRegressor(n_estimators=150,num_leaves=31,learning_rate=.07,n_jobs=4,random_state=41,verbosity=-1),'XGBoost':XGBRegressor(n_estimators=150,max_depth=5,learning_rate=.07,n_jobs=4,random_state=41,tree_method='hist'),'RandomForest':RandomForestRegressor(n_estimators=35,max_depth=12,min_samples_leaf=12,n_jobs=4,random_state=41)}
def clip(x):return np.clip(x,0,H)
def main():
    groups={'train':[f'F15-{i:02}' for i in range(1,8)],'validation':[f'F15-{i:02}' for i in range(13,16)],'test':[f'F1C-{i:02}' for i in range(16,29)],'stress':[f'F1C-{i:02}' for i in range(16,29)]}; sizes={'train':20000,'validation':4000,'test':6000,'stress':3000}; frames={s:generate(s,ids,sizes[s],100+i,s=='stress') for i,(s,ids) in enumerate(groups.items())}; data=pd.concat(frames.values(),ignore_index=True); data.to_csv(P/'synthetic_dataset.csv.gz',index=False,compression='gzip'); print('generated',data.shape,flush=True)
    tr=frames['train']; va=frames['validation']; scores=[]; fitted={}
    for name,m in candidates().items():
        start=time.perf_counter(); m.fit(tr[RAW],tr.blocked); p=clip(m.predict(va[RAW])); scores.append(dict(model=name,validation_MAE_h=mae(va.blocked,p),validation_RMSE_h=mse(va.blocked,p)**.5,train_seconds=time.perf_counter()-start)); fitted[name]=m; print(scores[-1],flush=True)
    pd.DataFrame(scores).to_csv(P/'model_selection.csv',index=False); winner=min(scores,key=lambda z:z['validation_MAE_h'])['model']; print('winner',winner,flush=True); models={}; metrics=[]; preds=[]; alarms=[]; policies=[]
    for target,b in zip(TARGETS,BASE):
        pure=fitted[winner] if target=='blocked' else candidates()[winner].fit(tr[RAW],tr[target]); hybrid=candidates()[winner].fit(tr[FEATURES],tr[target]-tr[b]); models[target]=(pure,hybrid)
    tb=tr[tr.option=='baseline']; vb=va[va.option=='baseline']; clf=LGBMClassifier(n_estimators=150,num_leaves=31,learning_rate=.06,n_jobs=4,random_state=41,verbosity=-1).fit(tb[FEATURES],tb.risk4); pr=clf.predict_proba(vb[FEATURES])[:,1]; y=vb.risk4.to_numpy().astype(bool); thresholds=np.arange(.05,1,.05); feasible=[q for q in thresholds if ((pr>=q)&~y).sum()/max(1,(~y).sum())<=.2]; threshold=max(feasible,key=lambda q:(((pr>=q)&y).sum(),q)) if feasible else 1.
    joblib.dump(dict(models=models,classifier=clf,threshold=float(threshold),features=FEATURES,raw_features=RAW,winner=winner),P/'models.joblib',compress=3)
    for s in ['validation','test','stress']:
        d=frames[s]; out=d[['split','scenario_id','origin_id','case_id','option','full','release','blocked','risk4','cost','fuel']].copy()
        for target,b in zip(TARGETS,BASE):
            p,h=models[target]; pp=clip(p.predict(d[RAW])); hp=clip(d[b]+h.predict(d[FEATURES]));
            for name,z in [('physics',d[b].to_numpy()),('pure_ml',pp),('hybrid',hp)]:
                out[f'{name}_{target}']=z; metrics.append(dict(split=s,target=target,model=name,n=len(d),MAE=mae(d[target],z),RMSE=mse(d[target],z)**.5,bias=float(np.mean(z-d[target]))))
        base=d.option=='baseline'; b=d[base]; o=out[base]; pr=clf.predict_proba(b[FEATURES])[:,1]; out.loc[base,'ml_risk_score']=pr; truth=b.risk4.to_numpy().astype(bool)
        methods={'threshold80':b.fill/b.cap>=.8,'physics':(o.physics_full<o.physics_release)&(o.physics_full<=4),'pure_ml':(o.pure_ml_full<o.pure_ml_release)&(o.pure_ml_full<=4),'hybrid':(o.hybrid_full<o.hybrid_release)&(o.hybrid_full<=4),'ml_classifier':pr>=threshold}
        for method,alert in methods.items():
            a=np.asarray(alert); tp=int((a&truth).sum()); fp=int((a&~truth).sum()); fn=int((~a&truth).sum()); tn=int((~a&~truth).sum()); alarms.append(dict(split=s,model=method,tp=tp,fp=fp,fn=fn,tn=tn,recall=tp/max(1,tp+fn),precision=tp/max(1,tp+fp),FPR=fp/max(1,fp+tn),median_lead_min=float(b.loc[a&truth,'full'].median()*60),AP=average_precision_score(truth,pr) if method=='ml_classifier' else np.nan,Brier=brier_score_loss(truth,pr) if method=='ml_classifier' else np.nan,threshold=float(threshold) if method=='ml_classifier' else np.nan))
        out['cost_truth']=out.blocked*4+out.cost; out['co2_truth']=(out.blocked*60+out.fuel)*2.7; baseout=out[base].set_index('scenario_id'); oracle=out.groupby('scenario_id').cost_truth.min()
        for policy in ['baseline','physics','pure_ml','hybrid','oracle']:
            if policy=='baseline':sel=out[base].copy()
            else:
                score=out.cost_truth if policy=='oracle' else out[f'{policy}_blocked']*4+out.cost; sel=out.loc[score.groupby(out.scenario_id).idxmin()].copy()
            sel['policy']=policy; sel['delta_cost_proxy_million']=sel.cost_truth-sel.scenario_id.map(baseout.cost_truth); sel['delta_co2_proxy_kg']=sel.co2_truth-sel.scenario_id.map(baseout.co2_truth); sel['delta_blocked_h']=sel.blocked-sel.scenario_id.map(baseout.blocked); sel['regret_million']=sel.cost_truth-sel.scenario_id.map(oracle); sel['actual_hsse']='unknown'; sel['actual_decision']='HOLD'; policies.append(sel[['split','scenario_id','origin_id','option','policy','delta_cost_proxy_million','delta_co2_proxy_kg','delta_blocked_h','regret_million','actual_hsse','actual_decision']]);
        preds.append(out)
    pd.DataFrame(metrics).to_csv(P/'regression_benchmark.csv',index=False); pd.DataFrame(alarms).to_csv(P/'alarm_benchmark.csv',index=False); pd.concat(preds).to_csv(P/'predictions.csv.gz',index=False,compression='gzip'); pol=pd.concat(policies); pol.to_csv(P/'decision_handoff.csv.gz',index=False,compression='gzip'); summary=pol.groupby(['split','policy']).agg(n=('scenario_id','size'),delta_cost_million=('delta_cost_proxy_million','mean'),delta_co2_kg=('delta_co2_proxy_kg','mean'),delta_blocked_h=('delta_blocked_h','mean'),regret_million=('regret_million','mean'),cost_worse=('delta_cost_proxy_million',lambda x:(x>1e-8).sum())); summary.to_csv(P/'decision_summary.csv'); print(summary.to_string(),flush=True)
    from sklearn.inspection import permutation_importance
    d=frames['test'].sample(1500,random_state=4); m=models['blocked'][0]; imp=permutation_importance(m,d[RAW],d.blocked,n_repeats=2,random_state=4,scoring='neg_mean_absolute_error',n_jobs=1); pd.DataFrame(dict(feature=RAW,MAE_increase=imp.importances_mean,sd=imp.importances_std)).sort_values('MAE_increase',ascending=False).to_csv(P/'feature_importance.csv',index=False)
    (P/'run_metadata.json').write_text(json.dumps(dict(sizes=sizes,groups=groups,selected=winner,risk_threshold=float(threshold),seed=100),indent=2)); print('done',flush=True)
if __name__=='__main__':main()
