# IoT Dashboard

Send your micro:bit's sensors, servos and your own numbers to the IoT Dashboard over Bluetooth.
You need a **micro:bit V2** and the class dashboard open in Chrome or Edge.

## Add it to MakeCode

1. Open [makecode.microbit.org](https://makecode.microbit.org) and make a new project.
2. Click **Extensions** and paste `https://github.com/Iffwat/iot-Dashboard`.
3. Click **iot-dashboard**. If MakeCode asks to remove Radio, agree. The blocks appear under **IoT Dashboard**.

## Start the dashboard

This one block sends temperature, light, sound, tilt and buttons, twice a second.

```blocks
iotDashboard.start()
```

The micro:bit scrolls its name. Click **Connect micro:bit** on the dashboard and choose that name.
Touch the gold logo to see the name again.

## Show a sensor from the list

Choose your sensor, and its card appears on the dashboard with a picture that follows the value.

```blocks
iotDashboard.start()
basic.forever(function () {
    iotDashboard.showSensor(DashboardSensor.SoilMoisture, pins.analogReadPin(AnalogPin.P0))
    basic.pause(1000)
})
```

The list has soil moisture, water level, air temperature, air humidity, distance, infrared, motion,
gas and smoke, rain, light sensor, heart rate and counter.

## Show a DHT11 or DHT22

These sensors measure the temperature and the humidity of the air. One block shows both.
You do not need another extension for them.

```blocks
iotDashboard.start()
iotDashboard.showAirSensor(DashboardAirSensor.DHT11, DigitalPin.P2)
```

Put it in **on start**. It measures every 2 to 3 seconds. A bad measurement is left out, and a loose
wire cannot stop your program. The block uses 2 of your 4 names, and one program can read one DHT sensor.

## Show the compass

The compass is inside the micro:bit, so you need no other parts.

```blocks
iotDashboard.start()
iotDashboard.showCompass()
```

Put it in **on start**. The first time, the micro:bit asks you to **tilt to fill the screen**: tilt it
in every direction until all 25 lights are on. After that, hold it flat. The dashboard shows where the
top edge points to. Keep it away from magnets, motors, speakers and laptops, because they turn the needle.

This block does not use one of your 4 names.

## Show a line sensor with five outputs

For the sensor under a line-following robot. Choose the pins in the order of OUT1 to OUT5.

```blocks
iotDashboard.start()
iotDashboard.showLineSensors(DigitalPin.P0, DigitalPin.P8, DigitalPin.P12, DigitalPin.P13, DigitalPin.P14)
```

Put it in **on start**. One card shows all five, and it uses none of your 4 names. Some sensors give 1 on
the black line and others give 0: click **Set up** on the card to swap them. If left and right are the
wrong way round, choose the pins in the other order. Pins 3, 4, 6, 7, 9 and 10 belong to the screen, and
5 and 11 to the buttons, so do not use those.

## Move a servo and show it

These blocks move the servo, and its picture on the dashboard moves too. You do not need another
servo block or extension.

A servo that turns from 0 to 180 degrees:

```blocks
iotDashboard.start()
basic.forever(function () {
    if (input.lightLevel() < 50) {
        iotDashboard.turnServo(AnalogPin.P1, 180)
    } else {
        iotDashboard.turnServo(AnalogPin.P1, 0)
    }
    basic.pause(500)
})
```

A 360 degree servo spins like a wheel. It gets a speed from -100 to 100, and 0 stops it:

```blocks
iotDashboard.start()
input.onButtonPressed(Button.A, function () {
    iotDashboard.spinServo(AnalogPin.P2, 50)
})
input.onButtonPressed(Button.B, function () {
    iotDashboard.spinServo(AnalogPin.P2, 0)
})
```

* One program can move and show 4 servos. They use none of your 4 names.
* A servo cannot tell where it is, so the card shows what your program asked for.
* Give the servo its own 5 V power, and connect the GND wires together. A servo on the 3V pin can
  restart the micro:bit, and then the Bluetooth connection is lost.
* A 360 degree servo that still turns slowly at 0 has a small screw to adjust it.

## Show your own number

Use the block with a name when your sensor is not in the list, or when you have two of the same
sensor, such as "Tank 1" and "Tank 2".

```blocks
iotDashboard.start()
basic.forever(function () {
    iotDashboard.showValue("Tank 1", pins.analogReadPin(AnalogPin.P0))
    iotDashboard.showValue("Tank 2", pins.analogReadPin(AnalogPin.P1))
    basic.pause(1000)
})
```

Count something:

```blocks
let steps = 0
iotDashboard.start()
input.onGesture(Gesture.Shake, function () {
    steps += 1
    iotDashboard.showValue("Steps", steps)
})
```

* One program can show 4 sensors and names together. A name can be 16 letters long.
* Numbers keep 2 decimal places.

## Good to know

* The extension uses Bluetooth, so blocks from **Radio** cannot be in the same project.
* If the connection is lost, the micro:bit keeps the last 60 seconds and sends them when it is back.
* Your own **on button pressed** blocks and pictures on the screen still work.

## Supported targets

* for PXT/microbit

