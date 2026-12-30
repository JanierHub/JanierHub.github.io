# Banda sonora original: marimba, ukelele, bajo, percusión suave y mar. Hecha por síntesis, sin muestras de nadie.
import numpy as np, scipy.signal as ss, wave
SR=44100; BPM=104; b=60/BPM; BARS=32; N=int(BARS*4*b*SR); L=np.zeros(N); R=np.zeros(N); rs=np.random.RandomState(7)
f=lambda m:440*2**((m-69)/12)
def put(x,t,g=1,p=0):
    i=int(t*SR)%N; idx=(i+np.arange(len(x)))%N; np.add.at(L,idx,x*g*np.cos((p+1)*np.pi/4)); np.add.at(R,idx,x*g*np.sin((p+1)*np.pi/4))
def mar(m,d=1.1):
    t=np.arange(int(d*SR))/SR; w=f(m); x=np.sin(2*np.pi*w*t)*np.exp(-t*5)+.35*np.sin(2*np.pi*w*3.93*t)*np.exp(-t*16)+.1*np.sin(2*np.pi*w*9.4*t)*np.exp(-t*45)
    x[:200]+=rs.randn(200)*.12*np.linspace(1,0,200); return x*np.minimum(1,t*900)*np.minimum(1,(d-t)*30)
def uke(m,d=1.0,br=.5):
    n=int(SR/f(m)); buf=ss.lfilter([br],[1,br-1],rs.uniform(-1,1,n)); T=int(d*SR); e=np.zeros(T); e[:n]=buf
    x=ss.lfilter([1],np.r_[1,np.zeros(n-1),-.496,-.496],e); t=np.arange(T)/SR; x=ss.sosfilt(ss.butter(2,[180,6000],'band',fs=SR,output='sos'),x); return x/np.abs(x).max()*np.exp(-t*2.2)*np.minimum(1,(d-t)*40)
def bajo(m,d):
    t=np.arange(int(d*SR))/SR; w=f(m); return (np.sin(2*np.pi*w*t)+.3*np.sin(4*np.pi*w*t)*np.exp(-t*6))*np.minimum(1,t*200)*np.minimum(1,(d-t)*25)*np.exp(-t*1.4)
def shk(d=.07): t=np.arange(int(d*SR))/SR; return ss.sosfilt(ss.butter(4,6500,'high',fs=SR,output='sos'),rs.randn(len(t)))*np.sin(np.pi*t/d)**2
def bombo(): t=np.arange(int(.32*SR))/SR; return np.sin(2*np.pi*(52*t+22*(1-np.exp(-t*28))/28*4))*np.exp(-t*11)
def conga(w): t=np.arange(int(.28*SR))/SR; return (np.sin(2*np.pi*(w*t+3*(1-np.exp(-t*50))))*np.exp(-t*14)+.12*rs.randn(len(t))*np.exp(-t*90))
def pad(ch,d):
    t=np.arange(int(d*SR))/SR; x=sum(np.sin(2*np.pi*f(m)*t*(1+k*.0015)+k) for m in ch for k in(-1,0,1)); return x*np.sin(np.pi*np.clip(t/d,0,1))**.6
G=[55,59,62,67]; D=[54,57,62,66]; Em=[55,59,64,67]; C=[55,60,64,67]; Am=[57,60,64,69]; Bm=[54,59,62,66]
A=[(G,43),(D,38),(Em,40),(C,36)]; B=[(C,36),(D,38),(Bm,35),(Em,40),(C,36),(G,43),(Am,45),(D,38)]
prog=A+A+B+A+B+A; prog=(prog*2)[:32]
melA=[[(0,74),(1,79),(1.5,78),(2.5,74)],[(0,76),(.5,74),(1.5,69),(3,71)],[(0,71),(1,76),(1.5,74),(2.5,71)],[(0,72),(.5,74),(1.5,76),(3,74)]]
melB=[[(0,76),(.75,79),(1.5,84),(3,83)],[(0,81),(1.5,78),(2.5,74)],[(0,78),(.75,74),(1.5,71),(3,74)],[(0,76),(1,79),(2,83)],[(0,84),(.75,83),(1.5,79),(3,76)],[(0,79),(1.5,74),(2.5,71)],[(0,72),(.75,76),(1.5,81),(3,79)],[(0,78),(1,76),(2,74),(3,69)]]
sec=['A']*8+['B']*8+['A']*4+['B']*8+['A']*4
bi=0
for k,(ch,rt) in enumerate(prog):
    t0=k*4*b; s=sec[k]; bi=bi+1 if s=='B' and k and sec[k-1]=='B' else 0
    for i,(x,ac) in enumerate(((0,1),(1,.6),(1.5,.75),(2.5,.8),(3,.55),(3.5,.7))):
        o=ch if i%2==0 else ch[::-1]
        for j,m in enumerate(o): put(uke(m+12,.8),t0+x*b+j*.011+rs.normal()*.003,.085*ac,-.35)
    for x,m,d in ((0,rt,1.3),(1.5,rt+7,.9),(2.5,rt+12,.6),(3,rt+7,.8)): put(bajo(m,d*b),t0+x*b,.24)
    if k>=4:
        mel=melB[bi%8] if s=='B' else melA[k%4]
        for x,m in mel: put(mar(m),t0+x*b+rs.normal()*.004,.2,.25); put(mar(m),t0+(x+.75)*b,.045,-.6)
    for i in range(8): put(mar(ch[(i*3)%4]+12,.5),t0+i*.5*b,.038,.6)
    put(pad([m for m in ch],4*b),t0,.006)
    if k>=2:
        put(bombo(),t0,.34); put(bombo(),t0+2.5*b,.22)
        for i in range(8): put(shk(),t0+(i*.5+(.04 if i%2 else 0))*b,.06 if i%2 else .035,.4)
        for x,w in ((1,210),(1.75,290),(2,210),(3,290),(3.5,340)): put(conga(w),t0+x*b,.1,-.5)
t=np.arange(N)/SR
for ch,ph in ((L,0),(R,1.1)):
    n=rs.randn(N); w=ss.sosfiltfilt(ss.butter(2,[250,2600],'band',fs=SR,output='sos'),np.r_[n[-4000:],n,n[:4000]])[4000:-4000]; ch+=w*.02*(.35+.65*np.sin(np.pi*4*t/(N/SR)+ph)**4)
ir=rs.randn(int(1.1*SR),2)*np.exp(-np.arange(int(1.1*SR))/SR*5.5)[:,None]; X=np.c_[L,R]
for c in(0,1):
    w=np.fft.irfft(np.fft.rfft(X[:,c])*np.fft.rfft(ir[:,c],N),N); X[:,c]+=w/np.abs(w).max()*.09
X=np.tanh(X*1.25); X*=.8/np.abs(X).max()
with wave.open('m.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((X*32767).astype('<i2').tobytes())
print(N/SR,'s rms',np.sqrt((X**2).mean()))
