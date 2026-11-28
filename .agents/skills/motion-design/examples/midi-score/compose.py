"""Original Atlas 18s score. MIDI composition -> downloaded SF2 -> separate stems.
No neural service, no oscillator substitute. Deterministic performance, 128 BPM.
"""
import os,sys,json,math,hashlib,wave
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'pydeps'))
import numpy as np
import mido
from tinysoundfont import Synth
SR=48000; DUR=18.; BPM=128; BEAT=60/BPM; TPB=960
rng=np.random.default_rng(287)
if not os.path.isfile('GeneralUser.sf2'):
 raise SystemExit('Missing GeneralUser.sf2. Read README.md and run fetch-instruments.py after reviewing the upstream license.')
os.makedirs('stems',exist_ok=True)
# GM programs use zero-based numbers; channel 9 is MIDI's percussion channel 10.
parts={
 'drums':{'ch':9,'program':25,'bank':128,'name':'808/909'},
 'bass':{'ch':1,'program':38,'bank':0,'name':'Synth Bass 1'},
 'keys':{'ch':0,'program':4,'bank':0,'name':'Tine Electric Piano'},
 'pluck':{'ch':2,'program':12,'bank':0,'name':'Marimba'},
 'pad':{'ch':3,'program':89,'bank':0,'name':'Warm Pad'},
 'lead':{'ch':4,'program':98,'bank':0,'name':'Crystal'},
 'transitions':{'ch':5,'program':119,'bank':0,'name':'Reverse Cymbal'},
}
notes={p:[] for p in parts}
def note(p,start,n,dur,vel):
 start=max(0,float(start));end=min(17.6,start+dur)
 if end>start: notes[p].append([start,end,int(n),int(max(1,min(127,vel)))])
def chord(p,start,ns,dur,vel):
 for i,n in enumerate(ns): note(p,start+i*.004,n,dur,vel+int(rng.integers(-4,5)))
def drum(t,n,v=90,d=.1):note('drums',t,n,d,v)
# Harmony: Dm9, Bbmaj9, Fmaj9, Cadd9. Original concise pluck phrase, variations.
roots=[38,34,41,36];voicings=[[53,57,60,64],[53,57,62,65],[57,60,64,67],[55,60,62,64]]
# Pickup: dry rim/hat pattern under the two typographic hits.
for t,n,v in [(0.02,37,78),(.26,42,53),(.49,37,67),(.73,42,65),(.94,46,53)]:drum(t,n,v)
chord('keys',.04,[62,65,69,76],.19,66)
chord('keys',.40,[65,69,72,76],.19,61)
# First drop. A new musical phrase is deliberately reset after the editorial silence.
sections=[(1.05,9.18,0),(10.2,13.68,0),(13.7,16.67,2)]
bar_info=[]
for section_start,section_end,harmstart in sections:
 bar=0
 while section_start+bar*BEAT*4<section_end-.10:
  st=section_start+bar*BEAT*4; hi=(harmstart+bar)%4;root=roots[hi];vs=voicings[hi]
  bar_info.append({'time':round(st,5),'root_midi':root,'chord':vs})
  # UK-garage leaning 2-step: syncopated kicks, stable backbeat, a few ghost hits.
  kicks=[(0,111),(1.75,97),(2.5,105)] if bar%2==0 else [(0,111),(1.5,91),(2.75,102)]
  for b,v in kicks:
   t=st+b*BEAT
   if t<section_end-.08:drum(t,36,v,.16)
  for b in [1,3]:
   t=st+b*BEAT
   if t<section_end-.08:
    drum(t,38,95,.13);drum(t+.011,39,64,.12)
  for j in range(8):
   b=j*.5; swing=.025 if j%2 else 0;t=st+b*BEAT+swing
   if t<section_end-.10:drum(t+float(rng.uniform(-.004,.004)),42,[63,39,67,45,59,40,70,44][j],.055)
  for b in [.75,2.75]:
   t=st+b*BEAT+.013
   if t<section_end-.08:drum(t,70,44,.08)
  if bar%2:
   t=st+3.5*BEAT
   if t<section_end-.08:drum(t,46,48,.14)
  # Bass follows the harmonic root, fifth, octave, with a distinct rhythmic figure.
  for b,n,d,v in [(0,root,.62,103),(.875,root,.25,78),(1.75,root+12,.22,89),(2.5,root,.38,97),(3.25,root+7,.25,76)]:
   t=st+b*BEAT
   if t<section_end-.1:note('bass',t,n,min(d*BEAT,section_end-t),v)
  # Off-beat electric piano stabs; pad is a quiet harmonic bed, not a long wash.
  for b in [.5,1.75,2.5,3.25]:
   t=st+b*BEAT
   if t<section_end-.12:chord('keys',t,vs,min(.28,section_end-t),68 if b==.5 else 56)
  chord('pad',st,[n+12 for n in vs[:3]],min(1.4,section_end-st),43)
  # Call-and-response pluck phrase. Spaces matter as much as note density.
  motif=[(0.5,74,.22,82),(1.25,77,.18,68),(1.75,81,.28,79),(2.75,79,.16,64),(3.25,77,.32,76)]
  if hi==1:motif=[(.5,77,.23,80),(1.25,74,.18,65),(1.75,72,.3,76),(3,69,.32,69)]
  elif hi==2:motif=[(.5,76,.2,77),(1.25,79,.2,68),(1.75,81,.25,80),(2.75,84,.23,72),(3.25,81,.30,75)]
  elif hi==3:motif=[(.5,79,.22,77),(1.25,76,.18,67),(1.75,74,.22,74),(3,72,.32,70)]
  # Reduced lead density while reading the incoming message.
  for b,n,d,v in motif:
   t=st+b*BEAT
   if t<section_end-.12:note('pluck',t,n,d,v-8 if 3.5<t<5.1 else v)
  if section_start>=10.2:
   for b,n in [(0,74),(1.5,77),(2.5,81)]:
    t=st+b*BEAT
    if t<section_end-.12:note('lead',t,n,.28,85)
  bar+=1
# Exact picture accents are on their real cue times, not forcibly quantized.
for t in [1.05,2.85,10.2,13.7]:
 drum(t,49,61 if t==2.85 else 74,.3)
for t in [6.6,7.85]:drum(t,37,69,.08)
# Small fill leading toward the tomorrow cut; stop before the edited silence.
for i,t in enumerate([8.72,8.84,8.96,9.08]):drum(t,38,48+12*i,.09)
# Reverse cymbal instruments end just before the physical arrival.
for end in [1.05,2.85,10.2,13.7]:note('transitions',max(0,end-.95),60,1.02,95)
# An intentional final Dm9 cadence, then a decaying tail instead of a chopped loop.
for b,n in [(0,81),(.25,77),(.5,74)]:note('pluck',16.65+b*BEAT,n,.24,80)
chord('keys',16.88,[50,57,60,64,69],.50,72)
chord('pad',16.88,[62,65,69,76],.53,38)
note('bass',16.88,38,.46,88);drum(16.88,36,99,.15)
# Write a standard, editable, multitrack MIDI file, including tempo and cue markers.
mid=mido.MidiFile(type=1,ticks_per_beat=TPB);cond=mido.MidiTrack();mid.tracks.append(cond)
cond.extend([mido.MetaMessage('track_name',name='Atlas / original 18s score'),mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(BPM)),mido.MetaMessage('time_signature',numerator=4,denominator=4),mido.MetaMessage('key_signature',key='Dm')])
tosec=lambda s:int(round(s/BEAT*TPB))
markers=[(0,'HOOK'),(1.05,'PHONE DROP'),(2.85,'SCREEN TAKEOVER'),(6.15,'HOLD SEND'),(7.85,'CAPSULE SEALED'),(9.35,'TOMORROW BREAK'),(10.2,'CAPSULE OPEN / RE-DROP'),(13.7,'ATLAS STING'),(18,'END')]
prev=0
for t,name in markers:
 tick=tosec(t);cond.append(mido.MetaMessage('marker',text=name,time=tick-prev));prev=tick
cond.append(mido.MetaMessage('end_of_track'))
for name,cfg in parts.items():
 tr=mido.MidiTrack();mid.tracks.append(tr);ch=cfg['ch'];tr.append(mido.MetaMessage('track_name',name=name+' | '+cfg['name']));tr.append(mido.Message('program_change',channel=ch,program=cfg['program']))
 # GM/GS percussion is on channel 10, program 25 (808/909 in this bank).
 tr.append(mido.Message('control_change',channel=ch,control=7,value=100));tr.append(mido.Message('control_change',channel=ch,control=10,value={'keys':52,'pluck':78,'pad':64,'lead':62}.get(name,64)))
 ev=[]
 for a,b,n,v in notes[name]:ev.extend([(tosec(a),1,mido.Message('note_on',channel=ch,note=n,velocity=v)),(tosec(b),0,mido.Message('note_off',channel=ch,note=n,velocity=0))])
 prev=0
 for tick,_,msg in sorted(ev,key=lambda x:(x[0],x[1])):tr.append(msg.copy(time=tick-prev));prev=tick
 tr.append(mido.Message('control_change',channel=ch,control=123,value=0,time=max(0,tosec(18)-prev)));tr.append(mido.MetaMessage('end_of_track'))
mid.save('Atlas-128bpm.mid')
# Render FROM the saved MIDI, not from a different hidden note sequence.
merged=[];cursor=0
for msg in mido.MidiFile('Atlas-128bpm.mid'):
 cursor+=msg.time;merged.append((cursor,msg))
assert abs(cursor-18)<.002
# Musical stereo effects: restrained delay/reverb, no external samples/oscillators.
def hp(x,f):
 # one-pole high-pass, vectorized via a finite exponential convolution
 a=math.exp(-2*math.pi*f/SR);L=min(12000,int(SR/f*9));h=-(1-a)*a**np.arange(L);h[0]+=1
 n=1<<(len(x)+L-1).bit_length();H=np.fft.rfft(h,n);out=np.fft.irfft(np.fft.rfft(x,n,axis=0)*H[:,None],n,axis=0)[:len(x)];return out.astype(np.float32)
def lowpass(x,f):return x-hp(x,f)
def echo(x,times,gains,cross=True):
 out=x.copy()
 for delay,gain in zip(times,gains):
  d=int(delay*SR)
  if d<len(x):out[d:]+=gain*(x[:-d,::-1] if cross else x[:-d])
 return out
N=int(SR*DUR);rendered={}
for name,cfg in parts.items():
 syn=Synth(gain=-9,samplerate=SR);sf=syn.sfload('GeneralUser.sf2');syn.program_select(cfg['ch'],sf,cfg['bank'],cfg['program'],is_drums=name=='drums');syn.control_change(cfg['ch'],10,{'keys':52,'pluck':78,'pad':64,'lead':62}.get(name,64));arr=np.zeros((N,2),np.float32);idx=0
 for t,msg in merged:
  pos=min(N,int(round(t*SR)))
  if pos>idx:arr[idx:pos]=np.frombuffer(syn.generate_simple(pos-idx),dtype=np.float32).reshape(-1,2);idx=pos
  if not msg.is_meta and getattr(msg,'channel',-1)==cfg['ch']:
   if msg.type=='note_on':syn.noteon(msg.channel,msg.note,msg.velocity)
   elif msg.type=='note_off':syn.noteoff(msg.channel,msg.note)
 if idx<N:arr[idx:]=np.frombuffer(syn.generate_simple(N-idx),dtype=np.float32).reshape(-1,2)
 if name=='bass':arr=lowpass(hp(arr,32),1700);arr=np.tanh(arr*1.5)*.75
 if name=='keys':arr=echo(hp(arr,170),[.073,.131,.239],[.09,.06,.05])
 if name=='pluck':arr=echo(hp(arr,370),[BEAT*.75,BEAT*1.5],[.18,.07])
 if name=='pad':arr=lowpass(hp(arr,400),4400);arr=echo(arr,[.119,.233,.347],[.16,.10,.06])
 if name=='lead':arr=lowpass(hp(arr,300),5000);arr=echo(arr,[BEAT*.75],[.15])
 if name=='transitions':arr=hp(arr,900)
 # Sidechain ducking gives bass/harmony room around kick attacks without master pumping.
 if name in ['bass','keys','pad','pluck']:
  env=np.ones(N,np.float32)
  for a,b,n,v in notes['drums']:
   if n==36:
    st=int(a*SR);end=min(N,st+int(.19*SR));z=np.arange(end-st)/SR;depth=.48 if name=='bass' else .22;env[st:end]*=1-depth*np.exp(-z/.052)
  arr*=env[:,None]
 # Exact silence/reset supports the visual cut. A reverse rise is retained separately.
 axis=np.arange(N)/SR;bed=np.ones(N);bed*=np.where(axis<9.18,1,np.where(axis<9.38,(9.38-axis)/.20,np.where(axis<10.18,0,np.where(axis<10.2,(axis-10.18)/.02,1))))
 if name!='transitions':arr*=bed[:,None]
 # A small 6ms start ramp and the final 450ms decay eliminate edge clicks.
 env=np.minimum(1,axis/.006)*np.minimum(1,np.maximum(0,(18-axis)/.45));arr*=env[:,None]
 gain={'drums':1.30,'bass':3.24,'keys':2.49,'pluck':1.84,'pad':1.68,'lead':.90,'transitions':1.2}[name];arr*=gain
 rendered[name]=arr
 arr.astype('<f4').tofile('stems/'+name+'.f32')
 print('Rendered',name,cfg['name'],'notes',len(notes[name]),'peak',round(float(np.max(np.abs(arr))),4))
mix=sum(rendered.values());assert np.isfinite(mix).all();mix.astype('<f4').tofile('mix.f32')
report={'title':'Atlas / In the moment','duration':18,'bpm':128,'key':'D minor / Dm9–Bbmaj9–Fmaj9–Cadd9','note_count':{k:len(v) for k,v in notes.items()},'instruments':parts,'soundfont_sha256':hashlib.sha256(open('GeneralUser.sf2','rb').read()).hexdigest(),'soundfont_source':'https://github.com/ad-si/GeneralUser','license_file':'GeneralUser-LICENSE.txt','method':'Multitrack MIDI written, reloaded and rendered using the downloaded sampled SoundFont; no neural API, no oscillator replacement.','cue_markers':markers,'auditioned':False}
json.dump(report,open('score-info.json','w'),indent=2,ensure_ascii=False)
print('MIDI and 18-second floating point stereo stems complete.')
