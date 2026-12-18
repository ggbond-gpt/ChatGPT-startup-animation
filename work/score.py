"""Original stereo score for the 8.30 second film."""
import numpy as np, wave
from pathlib import Path
fs=48000
t=np.arange(int(fs*8.30))/fs
mix=np.zeros((len(t),2))
rng=np.random.default_rng(778)
tau=np.pi*2
def put(a,p=0):
    mix[:,0]+=a*np.sqrt(.5-.47*p)
    mix[:,1]+=a*np.sqrt(.5+.47*p)
def noise(hz):
    return np.interp(t,np.arange(int(hz*9))/hz,rng.standard_normal(int(hz*9)))
def osc(f):
    return np.sin(tau*np.cumsum(np.broadcast_to(f,t.shape))/fs)
def tone(at,f,amp,tail=1.15,p=0):
    x=np.maximum(t-at,0)
    for d,a in [(1,1),(2.005,.37),(3.02,.17),(5.09,.066)]:
        put(amp*a*(1-np.exp(-x*200))*np.exp(-x*(2.5+0.62*d)/tail)*np.sin(x*tau*d*f+.22*np.sin(x*19)),p)
def hit(at,amp,f):
    x=np.maximum(0,t-at)
    put(amp*(1-np.exp(-x*850))*np.exp(-4*x)*np.tanh(1.14*np.sin(tau*(f*x+3.7*(1-np.exp(-42*x))))+.27*np.sin(tau*(2*f*x+7.4*(1-np.exp(-42*x)))) ))
    for p in [-.49,.49]:
        put(amp*(1-np.exp(-x*1500))*(.26*noise(780)*np.exp(-13*x)+.17*noise(9200)*np.exp(-45*x)),p)
def rush(at,w,g,s):
    x=(t-at)/w
    env=np.exp(-x*x)
    for p in [-1,1]:
        put(g*env*(noise(475)*.49+noise(2220)*.29+noise(13500)*.10)*(.9+.37*np.sin(x*1.9)*s*p),p)
    put(.27*g*env*osc(215-105*np.tanh(x*2)),.7*np.tanh(x)*s)
def chord(start,end,g,freqs):
    env=np.minimum(1,np.maximum(0,(t-start)/.65))*np.minimum(1,np.maximum(0,(end-t)/.88))
    for j,f in enumerate(freqs):
        for p in [-1,1]:
            put(env*g*(osc(f*(1+p*.0025)+.12*np.sin(t*4.7))+.19*osc(f*2))*(.84+.16*np.sin(5*t+j)),.73*p)
chord(-.2,2.91,.059,[73.416,110,220,293.66,329.63,440])
chord(2.73,5.57,.049,[55,146.83,220,261.63,329.63,392])
chord(5.34,8.35,.062,[73.416,110,146.83,220,293.66,369.99,440,554.36])
for q in [(0.2,.52,46),(.94,.24,73.4),(1.45,.74,55),(2.53,.38,48),(3.71,.76,55),(4.25,.36,73),(4.79,.43,55),(5.39,.92,42),(5.68,.45,55),(6.03,.36,73)]:hit(*q)
for q in [(.14,.18,.18,1),(.97,.29,.092,-1),(1.43,.29,.29,1),(1.97,.19,.17,-1),(2.48,.20,.33,1),(3.17,.16,.075,1),(3.68,.19,.31,-1),(4.65,.56,.12,1),(5.34,.29,.36,1),(5.72,.42,.14,-1),(6.58,.37,.08,1)]:rush(*q)
for i,f in enumerate([587.33,880,1108.73,1174.66]):
    tone(.37+i*.145,f,.067,1.53,i*.44-.7)
    tone(1.47+i*.061,f*1.5,.042,1.93,.7-i*.4)
for i in range(15):
    tone(3.79+1.55*(i/15)**.79,440*2**(i/9),.031,.22,np.sin(i*2))
x=np.clip((t-3.75)/1.6,0,1)
put(x*x*np.clip((5.43-t)/.1,0,1)*(.116*osc(120+760*x*x)+.044*osc(245+1516*x*x)),.53*np.sin(t*12))
for q in [(3.08,880,.106,1.62,-.32),(3.15,1318.51,.075,1.38,.39),(3.21,1760,.034,1.44,.5),(5.44,146.83,.18,2.7,0),(5.57,587.33,.096,2.4,-.4),(6.01,440,.125,2.5,.34),(6.35,659.26,.116,2.85,-.35),(6.87,880,.089,2.47,.23),(7.54,1174.66,.052,1.36,0)]:tone(*q)
dry=mix.copy()
for delay in [.063,.119,.165,.271,.363,.476,.592,.699,.814,.936]:
    n=int(fs*delay)
    mix[n:]+=dry[:-n,::-1]*.134*np.exp(-delay*2)
mix=np.tanh(mix*1.15)*.89
mix*=np.clip(t/.16,0,1)[:,None]*np.clip((8.3-t)/.63,0,1)[:,None]
print('peak and rms',abs(mix).max(),(mix**2).mean()**.5)
with wave.open(str(Path(__file__).with_name('Eclipse.wav')),'wb') as out:
    out.setparams((2,2,fs,0,'NONE','NONE'))
    out.writeframes((mix*32767).astype('<i2').tobytes())
