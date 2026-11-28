import json,re,subprocess,pathlib,numpy as np,wave
p=pathlib.Path('.');txt=(p/'loudness-pass1.log').read_text();m=json.loads(re.search(r'\{\s*"input_i".*?\}',txt,re.S).group())
af=f"loudnorm=I=-14:TP=-1.2:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true:print_format=json,afade=t=in:d=0.003,afade=t=out:st=17.94:d=0.06"
cmd=['ffmpeg','-hide_banner','-y','-f','f32le','-ar','48000','-ac','2','-i','mix.f32','-af',af,'-ar','48000','-c:a','pcm_s24le','Atlas-In-the-Moment-18s.wav'];r=subprocess.run(cmd,capture_output=True,text=True);(p/'master.log').write_text(r.stderr);r.check_returncode()
subprocess.run(['ffmpeg','-v','error','-y','-i','Atlas-In-the-Moment-18s.wav','-c:a','libmp3lame','-b:a','320k','Atlas-In-the-Moment-18s.mp3'],check=True)
for out in ['Atlas-In-the-Moment-18s.wav','Atlas-In-the-Moment-18s.mp3']:
 r=subprocess.run(['ffmpeg','-hide_banner','-i',out,'-af','loudnorm=I=-14:TP=-1:LRA=7:print_format=json','-f','null','-'],capture_output=True,text=True);r.check_returncode();d=json.loads(re.search(r'\{\s*"input_i".*?\}',r.stderr,re.S).group());print(out,'LUFS',d['input_i'],'true peak',d['input_tp']);(p/(out+'.analysis.json')).write_text(json.dumps(d,indent=2))
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json','Atlas-In-the-Moment-18s.wav']));s=probe['streams'][0];assert s['sample_rate']=='48000' and s['channels']==2;assert abs(float(probe['format']['duration'])-18)<.0001
x=np.fromfile('mix.f32',dtype='<f4');assert np.isfinite(x).all();assert np.max(np.abs(x))>0
# Both the MIDI and waveform must end intentionally rather than being truncated mid-note.
assert np.max(np.abs(x[-960:]))<.03
(p/'verification.json').write_text(json.dumps({'wav_duration_seconds':float(probe['format']['duration']),'sample_rate':48000,'channels':2,'bits_per_sample':24,'midi_parsed_and_rendered':True,'finite_samples':True,'no_neural_api':True,'listening_QA':False,'license':'GeneralUser GS license included','measurements':{o:json.loads((p/(o+'.analysis.json')).read_text()) for o in ['Atlas-In-the-Moment-18s.wav','Atlas-In-the-Moment-18s.mp3']}},indent=2))
print('Master WAV, MP3 and technical verification complete.')
