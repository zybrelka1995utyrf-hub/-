# Собирает data/words.txt: слово + номер(а) ударной гласной, по убыванию частоты
# Нужны распакованные рядом колёса silero-stress (папка silero) и wordfreq (папка wordfreq_pkg), а также torch и msgpack. Запуск: python build_dict.py 180000
import sys,gzip,re,warnings
from multiprocessing import Pool
sys.path.insert(0,'silero'); warnings.filterwarnings('ignore')
import msgpack
from silero_stress import load_accentor
V='аеёиоуыэюя'; A=None
def init():
    global A; A=load_accentor()
def alts(m):
    p=m.find('+')
    return sum(c in V for c in m[:p])+1 if p>=0 else 0
def run(ws):
    out=[]
    for w in ws:
        try: m=A(w)
        except Exception: continue
        m=m.lower(); plain=m.replace('+',''); n=alts(m)
        if n==0: continue
        out.append((w,plain,n))
    return out
if __name__=='__main__':
    N=int(sys.argv[1])
    d=msgpack.load(gzip.open('wordfreq_pkg/wordfreq/data/large_ru.msgpack.gz'),raw=False)
    ws=[x for b in d[1:] for x in b if re.fullmatch('[а-яё]+',x) and any(c in V for c in x) and len(x)<20][:N]
    init(); h=A.homosolver.homodict
    print(type(h),list(h.items())[:3],file=sys.stderr); print(list(A.homosolver.yohomodict.items())[:3],file=sys.stderr)
    ch=[ws[i:i+1000] for i in range(0,len(ws),1000)]
    seen={}
    with Pool(4,init) as p:
        for r in p.imap(run,ch):
            for w,pl,n in r: seen.setdefault(pl,n)
    lines=[]
    for w,n in seen.items():
        s=str(n)
        for v in (h.get(w) or []):
            k=alts(v.lower()) if isinstance(v,str) else 0
            if k and str(k) not in s and v.replace('+','').lower()==w: s+=str(k)
        nv=sum(c in V for c in w)
        lines.append(w+('' if nv==1 else s))
    open('../data/words.txt','w').write('\n'.join(lines))
    print(len(lines),file=sys.stderr)
