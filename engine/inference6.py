"""Sandbox-only frozen policy; no actual approval or transfer control."""
from hardening import *
from numbers import Real
R=json.loads((P/'locked_policy.json').read_text())
def infer(params):
    if not isinstance(params,dict) or set(params)!=set(INPUT): raise ValueError('Required keys: '+', '.join(INPUT))
    if any(not isinstance(v,Real) or isinstance(v,bool) or not np.isfinite(v) for v in params.values()): raise ValueError('All inputs must be finite numeric values')
    v={k:float(x) for k,x in params.items()}
    pos=['diam','rop','wash','bulk','cap','rate','rate_prev','transfer_rate','booked','wind_limit','wave_limit']; nonneg=['age','fill','eta','wind','wave']
    if any(v[k]<=0 for k in pos) or any(v[k]<0 for k in nonneg) or v['fill']>=v['cap'] or not 0<v['load']<=1 or not 0<=v['route']<=1: raise ValueError('Invalid physical inputs; full inventory requires operator review, not this forecast')
    if (v['wind_limit'],v['wave_limit']) not in [(12.,3.),(15.,4.)]: raise ValueError('Only the two hypothetical experiment envelopes are supported')
    outside=[k for k,(lo,hi) in R['bounds'].items() if not lo-1e-8<=v[k]<=hi+1e-8]; inside=not outside
    t=np.arange(N)*DT; damp=4*(1-np.exp(-np.floor(t)/4)); w=np.maximum(.1,v['wind']+v['wind_slope']*damp)[None,:]; h=np.maximum(.1,v['wave']+v['wave_slope']*damp)[None,:]; arr=lambda k:np.array([v[k]]); rows=[]; frames=[]
    for k,opt in enumerate(OPT):
        b=sim(np.full((1,N),v['rate']),w,h,arr('cap'),arr('fill'),arr('eta'),arr('wind_limit'),arr('wave_limit'),arr('transfer_rate'),arr('booked'),np.array([1.5]),ADV[k],RES[k]); frames.append({**v,'advance':ADV[k],'reserve':RES[k],**{c:float(x[0]) for c,x in zip(BASE,b)}})
    d=predict(pd.DataFrame(frames)); costs={}
    for i,opt in enumerate(OPT):
        row={'option':opt,'actual_hsse':'unknown','actual_decision':'HOLD','response_cost_proxy_million':COST[i],'response_fuel_proxy_L':FUEL[i]}
        for model in ['physics','pure_ml','hybrid']:
            for t in TARGETS:
                x=float(d.iloc[i][model+'_'+t]); row[model+'_'+t+'_h']=x
                if model=='physics':
                    q=R['residual90'][t]; row[t+'_validation_error_band_h']=[max(0,x-q),min(H,x+q)]
            row[model+'_cost_proxy_million']=4*row[model+'_blocked_h']+COST[i]; row[model+'_co2_proxy_kg']=2.7*(60*row[model+'_blocked_h']+FUEL[i]);
        rows.append(row)
    costs={m:np.array([r[m+'_cost_proxy_million'] for r in rows]) for m in ['physics','pure_ml','hybrid']}; choices={m:int(c.argmin()) for m,c in costs.items()}; ph,ml,hy=(choices[m] for m in ['physics','pure_ml','hybrid']); switch=bool(R['enabled'] and inside and ml==hy and ml!=ph and costs['pure_ml'][ph]-costs['pure_ml'][ml]>=R['margin'] and costs['hybrid'][ph]-costs['hybrid'][ml]>=R['margin'] and costs['physics'][ml]-costs['physics'][ph]<=R['allow']); selected=ml if switch else ph
    score=float(d.iloc[0].score); pa=bool(d.iloc[0].physics_full<d.iloc[0].physics_release and d.iloc[0].physics_full<=4); rescue=inside and score>=R['rescue_threshold'];
    return {'mode':'SYNTHETIC_SANDBOX','actual_decision':'HOLD','actual_hsse':'unknown','outside_training_marginal_range':outside,'ai_advisory_status':'eligible_for_sandbox_advisory' if inside else 'research_only_outside_training_support','risk4':{'physics_alert':pa,'ai_score_uncalibrated_research':score,'guarded_alert':bool(pa or rescue),'ai_rescue_used':bool(rescue and not pa)},'conditional_cost_min':{m:OPT[k] for m,k in choices.items()},'guarded_sandbox_option':OPT[selected],'ai_policy_switch':switch,'options':rows,'limitations':'No actual authorization. 24 h capped targets; time-to-full is without transfer; blocked potential inflow time equivalent is not rig downtime. Bands are validation residual ranges, not guaranteed intervals. Costs and CO2 proxies only.'}
if __name__=='__main__':
    import sys
    try: print(json.dumps(infer(json.loads(Path(sys.argv[1] if len(sys.argv)>1 else P/'example_input.json').read_text())),indent=2,allow_nan=False))
    except (ValueError,TypeError,KeyError) as e: print(json.dumps({'actual_decision':'HOLD','error':str(e)})); sys.exit(2)
