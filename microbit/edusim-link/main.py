# The Edusim Link: the one program that runs on a student's micro:bit V2.
#
# The board is a CONTROLLER AND A DISPLAY. It reports what it senses and does what it is
# told; the student's program lives in Edusim. So this file never changes per project, and
# one board works in the 3D app, HiFi and Edusim Stages with no reflashing.
#
# The protocol is one short line of text per message over the USB serial port at 115200
# baud, described in full in src/microbit/protocol.js, which is the other half of it.
# Keep the two in step, and bump VERSION here and LINK_VERSION there together.
#
# Built into a hex by `node tools/build-microbit-hex.mjs`, never by hand.

from microbit import *
import music

VERSION = 1

# V2 extras, each optional so a newer or older MicroPython cannot stop the link starting.
try:
    from microbit import microphone, SoundEvent
except ImportError:
    microphone = None
try:
    import audio
    from microbit import Sound
except ImportError:
    audio = None

uart.init(115200)


def send(text):
    uart.write(text + '\n')


# What the computer has asked to be sent. Light, compass and sound cost something on the
# board (light sensing borrows the display, the compass makes the student play its
# calibration game, the microphone lights its own LED), so each is off until a program
# asks for it.
want_light = False
want_compass = False
want_sound = False

# An "E" for Edusim until the computer says hello, so a student can see the right
# program is on the board.
display.show(Image('99990:90000:99900:90000:99990'))

SOUNDS = ('giggle', 'happy', 'hello', 'mysterious', 'sad', 'slide',
          'soaring', 'spring', 'twinkle', 'yawn')


def frame(code):
    # 25 digits, 0 to 9, row by row.
    if len(code) != 25:
        return
    rows = [code[i:i + 5] for i in range(0, 25, 5)]
    display.show(Image(':'.join(rows)))


def run(line):
    global want_light, want_compass, want_sound
    if not line:
        return
    op = line[0]
    arg = line[2:] if len(line) > 2 else ''
    if op == 'H':
        send('HI edusim-link ' + str(VERSION))
    elif op == 'D':
        frame(arg)
    elif op == 'X':
        display.scroll(arg[:40], wait=False)
    elif op == 'K':
        display.clear()
    elif op == 'P':
        parts = arg.split(' ')
        if len(parts) == 2:
            hz = int(parts[0])
            ms = int(parts[1])
            if hz > 0:
                music.pitch(hz, ms, wait=False)
            else:
                music.stop()
    elif op == 'F':
        if audio and arg in SOUNDS:
            audio.play(getattr(Sound, arg.upper()), wait=False)
    elif op == 'W':
        parts = arg.split(' ')
        if len(parts) == 2:
            on = parts[1] == '1'
            if parts[0] == 'L':
                want_light = on
            elif parts[0] == 'C':
                want_compass = on
            elif parts[0] == 'S':
                want_sound = on and microphone is not None


buffer = ''
pressed = {}


def edge(name, now):
    # Buttons are sent as EVENTS, down and up, so a tap that starts and ends between two of
    # the computer's frames is still seen.
    if pressed.get(name, False) != now:
        pressed[name] = now
        send('B ' + name + (' 1' if now else ' 0'))


send('HI edusim-link ' + str(VERSION))
last_motion = 0
last_env = 0

while True:
    # Read whatever the computer has sent, a whole line at a time.
    if uart.any():
        data = uart.read()
        if data:
            try:
                buffer += str(data, 'utf-8')
            except Exception:
                buffer = ''
        while '\n' in buffer:
            line, buffer = buffer.split('\n', 1)
            try:
                run(line.strip())
            except Exception:
                pass
        if len(buffer) > 200:
            buffer = ''

    a = button_a.is_pressed()
    b = button_b.is_pressed()
    edge('A', a)
    edge('B', b)
    edge('AB', a and b)
    edge('L', pin_logo.is_touched())
    edge('P0', pin0.is_touched())
    edge('P1', pin1.is_touched())
    edge('P2', pin2.is_touched())

    for g in accelerometer.get_gestures():
        send('G ' + g.replace(' ', '_'))
    if want_sound and microphone.was_event(SoundEvent.LOUD):
        send('G loud')

    t = running_time()
    if t - last_motion >= 50:
        last_motion = t
        x, y, z = accelerometer.get_values()
        send('A ' + str(x) + ' ' + str(y) + ' ' + str(z))
        if want_compass:
            send('C ' + str(compass.heading()))
    if t - last_env >= 500:
        last_env = t
        light = display.read_light_level() if want_light else -1
        sound = microphone.sound_level() if want_sound else -1
        send('E ' + str(temperature()) + ' ' + str(light) + ' ' + str(sound))

    sleep(15)
