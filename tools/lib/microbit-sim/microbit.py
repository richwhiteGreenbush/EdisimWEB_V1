# A stand-in for MicroPython's `microbit` module, so tools/check-microbit.mjs can run the real
# microbit/edusim-link/main.py under ordinary Python and read what it sends. Not a simulator of
# the board: just enough surface for main.py, scripted from tools/lib/microbit-sim/run.py.
import sys, json

LOG = []          # everything the program did, as (kind, value)
SCRIPT = {}       # what the "hardware" reports, set by run.py
CLOCK = [0]


class _Uart:
    def __init__(self):
        self.inbox = b''
    def init(self, baud):
        LOG.append(('uart', baud))
    def write(self, s):
        LOG.append(('tx', s))
    def any(self):
        return len(self.inbox) > 0
    def read(self):
        d, self.inbox = self.inbox, b''
        return d


uart = _Uart()


class Image:
    def __init__(self, s=''):
        self.s = s
    HEART = None


class _Display:
    def show(self, img, **kw):
        LOG.append(('show', getattr(img, 's', str(img))))
    def scroll(self, text, wait=True, **kw):
        LOG.append(('scroll', text))
    def clear(self):
        LOG.append(('clear', ''))
    def read_light_level(self):
        return SCRIPT.get('light', 77)


display = _Display()


class _Button:
    def __init__(self, name):
        self.name = name
    def is_pressed(self):
        return self.name in SCRIPT.get('pressed', ())


button_a = _Button('A')
button_b = _Button('B')


class _Pin:
    def __init__(self, name):
        self.name = name
    def is_touched(self):
        return self.name in SCRIPT.get('pressed', ())


pin_logo = _Pin('L')
pin0 = _Pin('P0')
pin1 = _Pin('P1')
pin2 = _Pin('P2')


class _Accel:
    def get_values(self):
        return tuple(SCRIPT.get('accel', (0, 0, -1024)))
    def get_gestures(self):
        g = tuple(SCRIPT.get('gestures', ()))
        SCRIPT['gestures'] = ()
        return g


accelerometer = _Accel()


class _Compass:
    def heading(self):
        return SCRIPT.get('heading', 90)


compass = _Compass()


class SoundEvent:
    LOUD = 'loud'
    QUIET = 'quiet'


class _Mic:
    def was_event(self, ev):
        return SCRIPT.pop('loud', False)
    def sound_level(self):
        return SCRIPT.get('sound', 40)


microphone = _Mic()


class Sound:
    GIGGLE = 'giggle'
    HAPPY = 'happy'
    HELLO = 'hello'
    MYSTERIOUS = 'mysterious'
    SAD = 'sad'
    SLIDE = 'slide'
    SOARING = 'soaring'
    SPRING = 'spring'
    TWINKLE = 'twinkle'
    YAWN = 'yawn'


def temperature():
    return SCRIPT.get('temp', 23)


def running_time():
    return CLOCK[0]


class Stop(Exception):
    pass


STEPS = []  # callables run.py queues, one per loop pass


def sleep(ms):
    CLOCK[0] += ms
    if not STEPS:
        raise Stop()
    STEPS.pop(0)()
