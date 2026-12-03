# Runs microbit/edusim-link/main.py against the stand-in microbit module, one loop pass per step
# in a JSON script read from stdin, and prints everything it did as JSON lines.
#   step: {"pressed": [...], "accel": [x,y,z], "gestures": [...], "rx": "H\n", "loud": true, "advance": ms}
import sys, json, os, types
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
import microbit

music = types.ModuleType('music')
music.pitch = lambda hz, ms, wait=True: microbit.LOG.append(('pitch', '%d %d' % (hz, ms)))
music.stop = lambda: microbit.LOG.append(('pitch', 'stop'))
sys.modules['music'] = music
audio = types.ModuleType('audio')
audio.play = lambda s, wait=True: microbit.LOG.append(('sound', s))
sys.modules['audio'] = audio

steps = json.load(sys.stdin)
def make(step):
    def apply():
        for k, v in step.items():
            if k == 'rx':
                microbit.uart.inbox += v.encode()
            elif k == 'advance':
                microbit.CLOCK[0] += v
            else:
                microbit.SCRIPT[k] = v
        microbit.LOG.append(('step', ''))
    return apply
microbit.STEPS.extend(make(s) for s in steps)

src = open(sys.argv[1]).read()
try:
    exec(compile(src, 'main.py', 'exec'), {'__name__': '__main__'})
except microbit.Stop:
    pass
for kind, value in microbit.LOG:
    print(json.dumps([kind, value]))
