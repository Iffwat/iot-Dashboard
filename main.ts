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

// Sensors that measure both the temperature and the humidity of the air.
enum DashboardAirSensor {
    //% block="DHT11"
    DHT11,
    //% block="DHT22"
    DHT22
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
    const COMPASS_NAME = "V=Compass"      // has a letter of its own, so it uses none of the four
    const LINE_NAME = "U=Line sensors"   // five sensors in one number, and a letter of its own too
    const SERVO_LETTERS = "MNOQ"         // one letter for each servo; a micro:bit can move four at a time
    const SERVO_REST = 100               // milliseconds between two changes of a servo sent at once
    const LONGEST_NAME = 16
    const LARGEST = 100000
    const AIR_REST = 2500       // milliseconds a DHT sensor needs between two measurements
    const AIR_PULSES = 42       // one when we let go, one to say hello, and 40 bits
    const AIR_LOOKS = 2000      // looks at the pin before giving up, a few milliseconds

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
    let airSensor = DashboardAirSensor.DHT11
    let airPin = DigitalPin.P0
    let airStarted = false
    let heading = -1            // the compass, in degrees; -1 until it is calibrated
    let compassStarted = false
    let calibrating = false
    let nameShown = false
    let linePins: DigitalPin[] = []
    let lineNow = -1            // what the five line sensors see: OUT1 is 16, OUT5 is 1
    let lineSent = -1
    let servoPins: AnalogPin[] = []
    let servoNames: string[] = []
    let servoNow: number[] = []     // an angle, or a speed for a servo that spins
    let servoSent: number[] = []
    let servoSentAt = 0
    let caughtUp = false        // true once this connection has sent a whole reading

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
            caughtUp = false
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
            nameShown = true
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

    /**
     * Show the air temperature and the humidity from a DHT11 or DHT22 on the dashboard.
     * One block shows both, and keeps them up to date. It uses 2 of the 4 names.
     * @param sensor the kind of sensor
     * @param pin the pin of the sensor's data wire
     */
    //% blockId=iotdashboard_show_air_sensor
    //% block="show $sensor at pin $pin on dashboard"
    //% weight=93
    export function showAirSensor(sensor: DashboardAirSensor, pin: DigitalPin): void {
        airSensor = sensor
        airPin = pin
        if (airStarted) return
        airStarted = true
        start()
        control.inBackground(watchAir)
    }

    /**
     * Show the direction the top of the micro:bit points to, on a compass on the dashboard.
     * The first time, tilt the micro:bit until all its lights are on. This calibrates the compass.
     */
    //% blockId=iotdashboard_show_compass
    //% block="show compass on dashboard"
    //% weight=92
    export function showCompass(): void {
        if (compassStarted) return
        compassStarted = true
        start()
        if (ready) waiting.push(COMPASS_NAME)
        control.inBackground(watchCompass)
    }

    // The first look at the compass starts the calibration, which needs the whole screen.
    // The other sensors keep working while the student tilts the board.
    function watchCompass(): void {
        while (!nameShown) basic.pause(100)
        calibrating = true
        input.compassHeading()
        calibrating = false
        while (true) {
            const now = input.compassHeading()
            if (now >= 0 && now < 360) heading = now
            basic.pause(200)
        }
    }

    /**
     * Show a line sensor with five outputs on the dashboard. The lights change as soon as
     * a sensor sees the line. Choose the pins in the order of OUT1 to OUT5.
     * @param out1 the pin of OUT1
     * @param out2 the pin of OUT2
     * @param out3 the pin of OUT3
     * @param out4 the pin of OUT4
     * @param out5 the pin of OUT5
     */
    //% blockId=iotdashboard_show_line_sensors
    //% block="show line sensors on dashboard|OUT1 at $out1|OUT2 at $out2|OUT3 at $out3|OUT4 at $out4|OUT5 at $out5"
    //% out1.defl=DigitalPin.P0 out2.defl=DigitalPin.P8 out3.defl=DigitalPin.P12
    //% out4.defl=DigitalPin.P13 out5.defl=DigitalPin.P14
    //% weight=91
    export function showLineSensors(out1: DigitalPin, out2: DigitalPin, out3: DigitalPin, out4: DigitalPin, out5: DigitalPin): void {
        const first = linePins.length == 0
        linePins = [out1, out2, out3, out4, out5]
        if (!first) return
        start()
        if (ready) waiting.push(LINE_NAME)
        control.inBackground(watchLine)
    }

    function watchLine(): void {
        while (true) {
            let seen = 0
            for (let i = 0; i < linePins.length; i++) seen = seen * 2 + pins.digitalReadPin(linePins[i])
            lineNow = seen
            basic.pause(25)
        }
    }

    /**
     * Turn a servo to an angle, and show it on the dashboard. The servo on the card turns too.
     * @param pin the pin of the servo's signal wire
     * @param angle where to turn to, from 0 to 180 degrees, eg: 90
     */
    //% blockId=iotdashboard_turn_servo
    //% block="turn servo at $pin to $angle ° and show on dashboard"
    //% pin.defl=AnalogPin.P1
    //% angle.shadow="protractorPicker" angle.defl=90
    //% parts="microservo" trackArgs=0
    //% weight=89
    export function turnServo(pin: AnalogPin, angle: number): void {
        if (isNaN(angle)) return
        const goal = Math.round(Math.constrain(angle, 0, 180))
        moveServo(pin, "Servo", goal, goal)
    }

    /**
     * Spin a 360 degree servo, and show it on the dashboard. The wheel on the card spins too.
     * @param pin the pin of the servo's signal wire
     * @param speed how fast, from -100 to 100. At 0 it stops, and below 0 it spins the other way, eg: 50
     */
    //% blockId=iotdashboard_spin_servo
    //% block="spin servo at $pin with speed $speed \\% and show on dashboard"
    //% pin.defl=AnalogPin.P1
    //% speed.shadow="speedPicker" speed.defl=50
    //% parts="microservo" trackArgs=0
    //% weight=88
    export function spinServo(pin: AnalogPin, speed: number): void {
        if (isNaN(speed)) return
        const part = Math.round(Math.constrain(speed, -100, 100))
        moveServo(pin, "Spin servo", part, Math.round(90 + part * 0.9))     // 90 means stop
    }

    // The servo always moves. Only the first four pins also get a card.
    function moveServo(pin: AnalogPin, kind: string, value: number, position: number): void {
        pins.servoWritePin(pin, position)
        start()
        const label = kind + " P" + (pin - AnalogPin.P0)
        let place = servoPins.indexOf(pin)
        if (place < 0) {
            if (servoPins.length >= SERVO_LETTERS.length) return
            place = servoPins.length
            servoNow.push(value)
            servoSent.push(value)
            servoNames.push("")
            servoPins.push(pin)
        }
        servoNow[place] = value
        if (servoNames[place] == label) return
        servoNames[place] = label
        if (ready) waiting.push(servoLine(place))
    }

    function servoLine(place: number): string {
        return SERVO_LETTERS.charAt(place) + "=" + servoNames[place]
    }

    // The sensor is slow, so it is read in the background and never holds up the program.
    // A bad measurement is left out, and the next one follows soon.
    function watchAir(): void {
        while (true) {
            const bytes = airBytes(airPulses(airPin))
            if (bytes) showAir(airSensor, bytes)
            basic.pause(AIR_REST)
        }
    }

    // Ask the sensor to measure, then time how long each of its signals stays high.
    // Every wait has a limit, so a loose wire or a missed signal cannot stop the micro:bit.
    function airPulses(pin: DigitalPin): number[] {
        const lengths: number[] = []
        for (let i = 0; i < AIR_PULSES; i++) lengths.push(0)    // make room before the race starts
        let found = 0

        pins.setPull(pin, PinPullMode.PullUp)
        pins.digitalWritePin(pin, 0)
        basic.pause(20)
        pins.digitalReadPin(pin)            // let go of the wire
        while (found < AIR_PULSES) {
            if (!pastLevel(pin, 0)) break
            const rise = control.micros()
            if (!pastLevel(pin, 1)) break
            lengths[found] = control.micros() - rise
            found += 1
        }
        return lengths.slice(0, found)
    }

    function pastLevel(pin: DigitalPin, level: number): boolean {
        for (let i = 0; i < AIR_LOOKS; i++) {
            if (pins.digitalReadPin(pin) != level) return true
        }
        return false
    }

    // The last 40 signals are the bits: about 27 microseconds for 0 and 70 for 1.
    // The fifth byte is the sum of the others. If it is wrong, so is the measurement.
    function airBytes(lengths: number[]): number[] {
        const first = lengths.length - 40
        if (first < 0) return null
        const bytes = [0, 0, 0, 0, 0]
        for (let i = 0; i < 40; i++) {
            const byte = Math.idiv(i, 8)
            bytes[byte] = bytes[byte] * 2 + (lengths[first + i] > 48 ? 1 : 0)
        }
        const sum = bytes[0] + bytes[1] + bytes[2] + bytes[3]
        return sum > 0 && sum % 256 == bytes[4] ? bytes : null
    }

    function showAir(sensor: DashboardAirSensor, bytes: number[]): void {
        let humidity = 0
        let temperature = 0
        if (sensor == DashboardAirSensor.DHT22) {
            humidity = (bytes[0] * 256 + bytes[1]) / 10
            temperature = ((bytes[2] % 128) * 256 + bytes[3]) / 10
            if (bytes[2] >= 128) temperature = -temperature
        } else {
            humidity = bytes[0] + bytes[1] / 10
            temperature = bytes[2] + (bytes[3] % 128) / 10
            if (bytes[3] >= 128) temperature = -temperature
        }
        if (humidity > 100 || temperature < -40 || temperature > 80) return
        showSensor(DashboardSensor.AirTemperature, temperature)
        showSensor(DashboardSensor.AirHumidity, humidity)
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
        if (lineNow >= 0) line += ",U" + lineNow
        if (heading >= 0) line += ",V" + heading
        for (let i = 0; i < servoPins.length; i++) {
            line += "," + SERVO_LETTERS.charAt(i) + servoNow[i]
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
        if (compassStarted) waiting.unshift(COMPASS_NAME)
        if (linePins.length > 0) waiting.unshift(LINE_NAME)
        for (let i = servoPins.length - 1; i >= 0; i--) {
            waiting.unshift(servoLine(i))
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
                if (connected && session == current && waiting[0] == line) {
                    waiting.shift()
                    if (line.charAt(0) >= "0" && line.charAt(0) <= "9") caughtUp = true
                }
            } else if (connected && ready && caughtUp) {
                const change = nextChange()
                if (change.length > 0) bluetooth.uartWriteLine(change)
            }
            basic.pause(20)
        }
    }

    // A robot moves fast, so a change goes at once, between two readings. A servo that sweeps
    // changes all the time, so its changes wait a moment and leave room for the readings.
    function nextChange(): string {
        if (lineNow != lineSent) {
            lineSent = lineNow
            return "U" + lineSent
        }
        if (control.millis() - servoSentAt < SERVO_REST) return ""
        for (let i = 0; i < servoPins.length; i++) {
            if (servoNow[i] == servoSent[i]) continue
            servoSent[i] = servoNow[i]
            servoSentAt = control.millis()
            return SERVO_LETTERS.charAt(i) + servoSent[i]
        }
        return ""
    }

    // MakeCode keeps one handler for each button event, so using those events here would
    // switch off the student's own "on button A pressed". Looking at the buttons does not.
    function watchTouches(): void {
        while (true) {
            if (input.buttonIsPressed(Button.A)) pressed = pressed | 1
            if (input.buttonIsPressed(Button.B)) pressed = pressed | 2
            if (!connected && !calibrating && input.logoIsPressed()) basic.showString(control.deviceName())
            basic.pause(50)
        }
    }

    // Shown for a moment only, so the screen stays free for the student's own program.
    function flash(icon: IconNames): void {
        if (calibrating) return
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
