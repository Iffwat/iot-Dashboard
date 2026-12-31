// Runs when this extension is opened as a project of its own.
let steps = 0
iotDashboard.start()
input.onGesture(Gesture.Shake, function () {
    steps += 1
    iotDashboard.showValue("Steps", steps)
})
basic.forever(function () {
    iotDashboard.showSensor(DashboardSensor.SoilMoisture, pins.analogReadPin(AnalogPin.P0))
    basic.pause(1000)
})
