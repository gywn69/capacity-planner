"""Verify frozen artifacts and both provided fixtures without modifying the model."""
from pathlib import Path
import sys, json, math, hashlib
ROOT=Path(__file__).resolve().parents[1]
E=ROOT/'engine'
manifest=json.loads((ROOT/'ENGINE_SHA256.json').read_text())
for name, expected in manifest.items():
    assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==expected, name
sys.path.insert(0,str(E))
from inference6 import infer

def eq(a,b,path='result'):
    if isinstance(b,bool) or b is None or isinstance(b,str): assert type(a)==type(b) and a==b,path
    elif isinstance(b,(float,int)): assert isinstance(a,(float,int)) and math.isclose(a,b,rel_tol=1e-7,abs_tol=1e-7), (path,a,b)
    elif isinstance(b,dict):
        assert set(a)==set(b),path
        for k in b: eq(a[k],b[k],path+'.'+k)
    elif isinstance(b,list):
        assert len(a)==len(b),path
        for i,(x,y) in enumerate(zip(a,b)): eq(x,y,path+f'[{i}]')
for base,out in [('example_input','example_output'),('example_in_support','example_in_support_output')]:
    p=json.loads((E/(base+'.json')).read_text()); r=infer(p); expected=json.loads((E/(out+'.json')).read_text()); eq(r,expected)
    assert r['actual_decision']=='HOLD' and all(o['actual_decision']=='HOLD' for o in r['options'])
    assert not r['risk4']['physics_alert'] or r['risk4']['guarded_alert']
    if r['outside_training_marginal_range']: assert not r['ai_policy_switch'] and not r['risk4']['ai_rescue_used']
    print(base,'PASS',r['ai_advisory_status'],r['guarded_sandbox_option'])
    for changes in [{'fill':-1},{'eta':-1},{'rate':float('nan')},{'wind_limit':13},{'fill':p['cap']},{'rop':True},{'extra':1}]:
        try: infer({**p,**changes})
        except ValueError: pass
        else: raise AssertionError(f'Invalid input accepted: {changes}')
print('Frozen engine checksum, fixtures, invalid input and HOLD: PASS')
