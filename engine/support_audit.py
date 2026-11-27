from hardening import *
r=json.loads((P/'locked_policy.json').read_text()); ids=[f'F1C-{i:02}' for i in range(16,29)]; rows=[]
for name,seed,stress in [('fresh',20261127,False),('stress_new',20261128,True),('structural',20261129,True)]:
    d=generate_alt(ids,4000,seed) if name=='structural' else generate(name,ids,4000,seed,stress); b=d[d.option=='baseline'];
    for k,(lo,hi) in r['bounds'].items():
        fail=(b[k]<lo-1e-8)|(b[k]>hi+1e-8); rows.append(dict(split=name,feature=k,below=int((b[k]<lo-1e-8).sum()),above=int((b[k]>hi+1e-8).sum()),outside=int(fail.sum()),n=len(b)))
pd.DataFrame(rows).to_csv(P/'support_audit.csv',index=False)
