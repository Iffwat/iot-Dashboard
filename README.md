# IoT Dashboard

Send your micro:bit's sensors, and your own numbers, to the IoT Dashboard over Bluetooth.
You need a **micro:bit V2** and the class dashboard open in Chrome or Edge.

## Add it to MakeCode

1. Open [makecode.microbit.org](https://makecode.microbit.org) and make a new project.
2. Click **Extensions** and paste `github.com/Iffwat/iot-Dashboard`.
3. Click **iot-dashboard**. The blocks appear under **IoT Dashboard**.

## Start the dashboard

This one block sends temperature, light, sound, tilt and buttons, twice a second.

```blocks
iotDashboard.start()
```

The micro:bit scrolls its name. Click **Connect micro:bit** on the dashboard and choose that name.
Touch the gold logo to see the name again.

## Show your own number

Give the number a name, and a card with that name appears on the dashboard.

```blocks
iotDashboard.start()
basic.forever(function () {
    iotDashboard.showValue("Soil", pins.analogReadPin(AnalogPin.P0))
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

* You can use 4 names in one program. A name can be 16 letters long.
* Numbers keep 2 decimal places.

## Good to know

* The extension uses Bluetooth, so blocks from **Radio** cannot be in the same project.
* If the connection is lost, the micro:bit keeps the last 60 seconds and sends them when it is back.
* Your own **on button pressed** blocks and pictures on the screen still work.

## Supported targets

* for PXT/microbit

<script src="https://makecode.com/gh-pages-embed.js"></script><script>makeCodeRender("{{ site.makecode.home_url }}", "{{ site.github.owner_name }}/{{ site.github.repository_name }}");</script>
