import wave,math,random,struct
rng=random.Random(127)
rate=22050
a=b=0
buf=bytearray()
for i in range(rate*12):
 t=i/rate
 a=.94*a+.06*rng.uniform(-1,1)
 b=.78*b+.22*rng.uniform(-1,1)
 v=(a+.28*b)*(.6+.14*math.sin(t*math.tau/4))
 for onset in (1,1.28,4.2,6.4,6.7,8.5,10.3):
  u=t-onset
  if 0<u<.19:
   v+=.09*math.sin(math.pi*u/.19)**2*math.sin(math.tau*(1800+500*math.sin(onset)+1900*u)*u)
 buf.extend(struct.pack('<h',int(28000*v*min(1,t*10,(12-t)*10))))
with wave.open('playground/ambiente.wav','wb') as w:
 w.setparams((1,2,rate,0,'NONE','NONE'))
 w.writeframes(buf)
