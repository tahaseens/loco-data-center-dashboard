"""
sensors/sensor_node.py: ROS2 node for data center corridor environmental monitoring.

Reads from attached sensors (temperature, particulate, noise) via GPIO/serial
and publishes to ROS2 topics. Data is also forwarded to the API for
dashboard integration.

Hardware:
    Raspberry Pi 4 (or equivalent)
    BME280: temperature, humidity, pressure (I2C)
    PMS5003: PM2.5/PM10 particulate (UART)
    MAX4466: microphone / sound level (analog via ADC, e.g. MCP3008)

ROS2 topics published:
    /corridor/temperature     (std_msgs/Float32)
    /corridor/humidity        (std_msgs/Float32)
    /corridor/particulate_25  (std_msgs/Float32)   PM2.5 µg/m³
    /corridor/sound_level     (std_msgs/Float32)   dB SPL

Setup:
    source /opt/ros/humble/setup.bash
    pip install adafruit-circuitpython-bme280 adafruit-circuitpython-pms5003
    python sensors/sensor_node.py

See docs/sensor-setup.md for full wiring and calibration guide.
"""

import rclpy
from rclpy.node import Node
from std_msgs.msg import Float32
import time
import logging

log = logging.getLogger(__name__)

# Sampling interval in seconds
PUBLISH_INTERVAL = 30


class CorridorSensorNode(Node):
    def __init__(self):
        super().__init__("corridor_sensor_node")

        # Publishers
        self.pub_temp = self.create_publisher(Float32, "/corridor/temperature", 10)
        self.pub_humidity = self.create_publisher(Float32, "/corridor/humidity", 10)
        self.pub_pm25 = self.create_publisher(Float32, "/corridor/particulate_25", 10)
        self.pub_sound = self.create_publisher(Float32, "/corridor/sound_level", 10)

        self.timer = self.create_timer(PUBLISH_INTERVAL, self.read_and_publish)
        self.get_logger().info("Corridor sensor node started")

        # Initialize hardware
        self._init_sensors()

    def _init_sensors(self):
        """Initialize hardware sensors. Fails gracefully in simulation mode."""
        self.bme280 = None
        self.pms5003 = None

        try:
            import board
            import adafruit_bme280.basic as adafruit_bme280
            i2c = board.I2C()
            self.bme280 = adafruit_bme280.Adafruit_BME280_I2C(i2c)
            self.get_logger().info("BME280 initialized")
        except Exception as e:
            self.get_logger().warn(f"BME280 not available (simulation mode): {e}")

        try:
            import serial
            from pms5003 import PMS5003
            self.pms5003 = PMS5003(device="/dev/ttyAMA0", baudrate=9600)
            self.get_logger().info("PMS5003 initialized")
        except Exception as e:
            self.get_logger().warn(f"PMS5003 not available (simulation mode): {e}")

    def read_temperature(self) -> float:
        if self.bme280:
            return float(self.bme280.temperature)
        return -999.0  # sentinel for missing data

    def read_humidity(self) -> float:
        if self.bme280:
            return float(self.bme280.humidity)
        return -999.0

    def read_pm25(self) -> float:
        if self.pms5003:
            data = self.pms5003.read()
            return float(data.pm_ug_per_m3(2.5))
        return -999.0

    def read_sound_level(self) -> float:
        """
        Placeholder: implement ADC read for MAX4466 microphone.
        Returns dB SPL estimate from ADC voltage reading.
        See docs/sensor-setup.md for calibration procedure.
        """
        return -999.0

    def read_and_publish(self):
        readings = {
            "temperature": self.read_temperature(),
            "humidity": self.read_humidity(),
            "pm25": self.read_pm25(),
            "sound_level": self.read_sound_level(),
        }

        self.pub_temp.publish(Float32(data=readings["temperature"]))
        self.pub_humidity.publish(Float32(data=readings["humidity"]))
        self.pub_pm25.publish(Float32(data=readings["pm25"]))
        self.pub_sound.publish(Float32(data=readings["sound_level"]))

        self.get_logger().info(f"Published: {readings}")


def main():
    rclpy.init()
    node = CorridorSensorNode()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == "__main__":
    main()
