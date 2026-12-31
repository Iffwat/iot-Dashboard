// The sensors that most classes use. The dashboard has a picture for each of them.
enum DashboardSensor {
    //% block="soil moisture"
    SoilMoisture,
    //% block="water level"
    WaterLevel,
    //% block="air temperature"
    AirTemperature,
    //% block="air humidity"
    AirHumidity,
    //% block="distance"
    Distance,
    //% block="infrared"
    Infrared,
    //% block="motion"
    Motion,
    //% block="gas and smoke"
    GasAndSmoke,
    //% block="rain"
    Rain,
    //% block="light sensor"
    LightSensor,
    //% block="heart rate"
    HeartRate,
    //% block="counter"
    Counter
}

/**
 * Send your micro:bit's sensors to the IoT Dashboard.
 */
//% color="#1C4FD8" icon="\uf201" block="IoT Dashboard" weight=95
namespace iotDashboard {
    const VERSION = "v3"
    const STEP = 500            // milliseconds between readings
    const KEEP = 120            // lines to keep while waiting: 120 x 0.5 s = 60 seconds
    const OWN_LETTERS = "WXYZ"  // one letter for each of the student's own values
    const LONGEST_NAME = 16
    const LARGEST = 100000

    let started = false
    let connected = false
    let ready = false           // true once the page has said it is listening
    let session = 0
    let count = 0
    let lastReading = 0
    let pressed = 0             // buttons pressed since the last reading: 1 = A, 2 = B, 3 = both
    let waiting: string[] = []
    let ownNames: string[] = []
    let ownValues: number[] = []

    /**
     * Connect this micro:bit to the dashboard. It sends temperature, light, sound,
     * tilt and buttons. The name that scrolls past is the one to choose on the page.
     */
    //% blockId=iotdashboard_start
    //% block="start IoT dashboard"
    //% weight=100
    export function start(): void {
        if (started) return
        started = true

        // Sound and the gold logo need a micro:bit V2
        if (control.hardwareVersion().charAt(0) == "1") {
            control.inBackground(function () {
                basic.showString("USE V2")
            })
            return
        }

        bluetooth.onBluetoothConnected(function () {
            connected = true
            ready = false
            session += 1
            flash(IconNames.Yes)
        })
        bluetooth.onBluetoothDisconnected(function () {
            connected = false
            ready = false
            flash(IconNames.No)
        })
        bluetooth.onUartDataReceived(serial.delimiters(Delimiters.NewLine), function () {
            answer(bluetooth.uartReadUntil(serial.delimiters(Delimiters.NewLine)))
        })
        bluetooth.startUartService()

        lastReading = control.millis()
        loops.everyInterval(STEP, takeReading)
        control.inBackground(sendLines)
        control.inBackground(watchTouches)
        control.inBackground(function () {
            basic.showString(control.deviceName())
        })
    }

    /**
     * Show a sensor from the list on the dashboard, with a picture that follows its value.
     * For two of the same sensor, or one that is not in the list, use the block with a name.
     * @param sensor the kind of sensor
     * @param value the number from the sensor, eg: 0
     */
    //% blockId=iotdashboard_show_sensor
    //% block="show $sensor value $value on dashboard"
    //% weight=95
    export function showSensor(sensor: DashboardSensor, value: number): void {
        showValue(sensorName(sensor), value)
    }

    /**
     * Show your own number on the dashboard, such as soil moisture or a step count.
     * Use it again with the same name to change the number. You can have 4 names.
     * @param name what the card is called, eg: "Soil"
     * @param value the number to show, eg: 0
     */
    //% blockId=iotdashboard_show_value
    //% block="show $name value $value on dashboard"
    //% name.defl="Soil"
    //% weight=90
    export function showValue(name: string, value: number): void {
        start()
        const label = cleanName(name)
        if (label.length == 0 || isNaN(value)) return

        let place = ownNames.indexOf(label)
        if (place < 0) {
            if (ownNames.length >= OWN_LETTERS.length) return
            place = ownNames.length
            ownValues.push(0)
            ownNames.push(label)
            if (ready) waiting.push(nameLine(place))
        }
        ownValues[place] = Math.round(Math.constrain(value, -LARGEST, LARGEST) * 100) / 100
    }

    // The count follows the clock, so a missing number means the board itself stopped.
    function takeReading(): void {
        const now = control.millis()
        count += Math.max(1, Math.round((now - lastReading) / STEP))
        lastReading = now
        const buttons = pressed
        pressed = 0

        let line = "" + count
            + ",T" + input.temperature()
            + ",L" + input.lightLevel()
            + ",S" + input.soundLevel()
            + ",P" + input.rotation(Rotation.Pitch)
            + ",R" + input.rotation(Rotation.Roll)
            + ",B" + buttons
        for (let i = 0; i < ownNames.length; i++) {
            line += "," + OWN_LETTERS.charAt(i) + ownValues[i]
        }
        waiting.push(line)
        if (waiting.length > KEEP) waiting.shift()
    }

    // The page says "new" to start fresh, or "go" to continue after a lost connection.
    function answer(word: string): void {
        if (word == "new") waiting = []
        for (let i = ownNames.length - 1; i >= 0; i--) {
            waiting.unshift(nameLine(i))
        }
        if (word == "new") waiting.unshift(VERSION)
        ready = true
    }

    // Send the oldest line. Remove it only if the connection lasted until it was sent.
    function sendLines(): void {
        while (true) {
            if (connected && ready && waiting.length > 0) {
                const current = session
                const line = waiting[0]
                bluetooth.uartWriteLine(line)
                if (connected && session == current && waiting[0] == line) waiting.shift()
            }
            basic.pause(20)
        }
    }

    // MakeCode keeps one handler for each button event, so using those events here would
    // switch off the student's own "on button A pressed". Looking at the buttons does not.
    function watchTouches(): void {
        while (true) {
            if (input.buttonIsPressed(Button.A)) pressed = pressed | 1
            if (input.buttonIsPressed(Button.B)) pressed = pressed | 2
            if (!connected && input.logoIsPressed()) basic.showString(control.deviceName())
            basic.pause(50)
        }
    }

    // Shown for a moment only, so the screen stays free for the student's own program.
    function flash(icon: IconNames): void {
        basic.showIcon(icon)
        basic.pause(400)
        basic.clearScreen()
    }

    // The dashboard finds the picture from these names.
    function sensorName(sensor: DashboardSensor): string {
        switch (sensor) {
            case DashboardSensor.SoilMoisture: return "Soil moisture"
            case DashboardSensor.WaterLevel: return "Water level"
            case DashboardSensor.AirTemperature: return "Air temperature"
            case DashboardSensor.AirHumidity: return "Air humidity"
            case DashboardSensor.Distance: return "Distance"
            case DashboardSensor.Infrared: return "Infrared"
            case DashboardSensor.Motion: return "Motion"
            case DashboardSensor.GasAndSmoke: return "Gas and smoke"
            case DashboardSensor.Rain: return "Rain"
            case DashboardSensor.LightSensor: return "Light sensor"
            case DashboardSensor.HeartRate: return "Heart rate"
            default: return "Counter"
        }
    }

    function nameLine(place: number): string {
        return OWN_LETTERS.charAt(place) + "=" + ownNames[place]
    }

    function cleanName(name: string): string {
        let clean = ""
        for (let i = 0; i < name.length && clean.length < LONGEST_NAME; i++) {
            const letter = name.charAt(i)
            if (letter == "," || letter == "=" || letter < " ") continue
            if (letter == " " && (clean.length == 0 || clean.charAt(clean.length - 1) == " ")) continue
            clean += letter
        }
        if (clean.charAt(clean.length - 1) == " ") clean = clean.substr(0, clean.length - 1)
        return clean
    }
}
