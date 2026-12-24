import { Service, PlatformAccessory, CharacteristicValue } from 'homebridge';
import { DaikinApi } from './daikinapi.js';
import { AccessoryContext } from './types.js';
import { DaikinOnePlusPlatform } from './platform.js';

/**
 * Air Quality Sensor
 * Sensor to set or get air quality values. Handles both indoor and outdoor sensors.
 * Assumes PM2_5Density for particle density as actual units Daikin uses are unknown.
 */
export class DaikinOnePlusAQSensor {
  private service: Service;

  public constructor(
    private readonly platform: DaikinOnePlusPlatform,
    private readonly accessory: PlatformAccessory<AccessoryContext>,
    private readonly deviceId: string,
    private readonly daikinApi: DaikinApi,
    private readonly forIndoor: boolean,
  ) {
    // set accessory information
    this.accessory
      .getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Name, accessory.displayName)
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'Daikin')
      .setCharacteristic(this.platform.Characteristic.Model, accessory.context.device.model)
      .setCharacteristic(this.platform.Characteristic.SerialNumber, accessory.context.device.id)
      .setCharacteristic(this.platform.Characteristic.FirmwareRevision, accessory.context.device.firmwareVersion);

    // you can create multiple services for each accessory
    this.service =
      this.accessory.getService(this.platform.Service.AirQualitySensor) ||
      this.accessory.addService(this.platform.Service.AirQualitySensor);

    // set the service name, this is what is displayed as the default name on the Home app
    this.service.setCharacteristic(this.platform.Characteristic.Name, accessory.displayName);

    this.service.getCharacteristic(this.platform.Characteristic.AirQuality).onGet(() => {
      this.daikinApi.updateNow();
      return this.handleAirQualityGet();
    });
    this.service.getCharacteristic(this.platform.Characteristic.PM2_5Density).onGet(() => {
      this.daikinApi.updateNow();
      return this.handlePM2_5DensityGet();
    });
    if (this.forIndoor) {
      this.service.getCharacteristic(this.platform.Characteristic.VOCDensity).onGet(() => {
        this.daikinApi.updateNow();
        return this.handleVocDensityGet();
      });
    } else {
      this.service.getCharacteristic(this.platform.Characteristic.OzoneDensity).onGet(() => {
        this.daikinApi.updateNow();
        return this.handleOzoneGet();
      });
    }

    this.daikinApi.addListener(this.deviceId, this.updateValues.bind(this));
  }

  private updateValues() {
    this.service.updateCharacteristic(this.platform.Characteristic.AirQuality, this.handleAirQualityGet());
    if (this.forIndoor) {
      this.service.updateCharacteristic(this.platform.Characteristic.VOCDensity, this.handleVocDensityGet());
    } else {
      this.service.updateCharacteristic(this.platform.Characteristic.OzoneDensity, this.handleOzoneGet());
    }
    const aqValue = this.handleAirQualityValueGet();
    this.service.setCharacteristic(this.platform.Characteristic.Name, `${this.accessory.displayName} ${aqValue}`);
    this.service.updateCharacteristic(this.platform.Characteristic.PM2_5Density, this.handlePM2_5DensityGet());
  }

  /**
   * Handle requests to get the current value of the "Air Quality" characteristic
   */
  private handleAirQualityGet(): CharacteristicValue {
    const currentAqLevel = this.daikinApi.getAirQualityLevel(this.deviceId, this.forIndoor);

    let currentValue = this.platform.Characteristic.AirQuality.UNKNOWN;
    switch (currentAqLevel) {
      case 0:
        currentValue = this.platform.Characteristic.AirQuality.GOOD;
        break;
      case 1:
        currentValue = this.platform.Characteristic.AirQuality.FAIR;
        break;
      case 2:
        currentValue = this.platform.Characteristic.AirQuality.INFERIOR;
        break;
      case 3:
        currentValue = this.platform.Characteristic.AirQuality.POOR;
        break;
    }
    this.platform.log.debug('%s - Get AirQuality: %d', this.accessory.displayName, currentValue);
    return currentValue;
  }

  /**
   * Handle requests to get the current value of the "Ozone Density" characteristic
   */
  private handleOzoneGet(): CharacteristicValue {
    let currentValue = this.daikinApi.getOzone(this.deviceId, this.forIndoor);
    if (currentValue < 0) {
      currentValue = 0;
    } else if (currentValue > 1000) {
      currentValue = 1000;
    }
    this.platform.log.debug('%s - Get Ozone: %d', this.accessory.displayName, currentValue);
    return currentValue;
  }

  /**
   * Handle requests to get the current value of the "Current Temperature" characteristic
   */
  private handleAirQualityValueGet(): CharacteristicValue {
    let currentValue = this.daikinApi.getAirQualityValue(this.deviceId, this.forIndoor);
    // set this to a valid value for CurrentTemperature
    if (currentValue < 0) {
      currentValue = 0;
    } else if (currentValue > 500) {
      currentValue = 500;
    }
    this.platform.log.debug('%s - Get AirQualityValue: %d', this.accessory.displayName, currentValue);
    return currentValue;
  }

  /**
   * Handle requests to get the current value of the "PM2.5 Density" characteristic
   */
  private handlePM2_5DensityGet(): CharacteristicValue {
    let currentValue = this.daikinApi.getPM2_5Density(this.deviceId, this.forIndoor);
    // set this to a valid value for CurrentTemperature
    if (currentValue < 0) {
      currentValue = 0;
    } else if (currentValue > 1000) {
      currentValue = 1000;
    }
    this.platform.log.debug('%s - Get PM2_5Density: %d', this.accessory.displayName, currentValue);
    return currentValue;
  }

  /**
   * Handle requests to get the current value of the "Current Relative Humidity" characteristic
   */
  private handleVocDensityGet(): CharacteristicValue {
    let currentValue = this.daikinApi.getVocDensity(this.deviceId, this.forIndoor);
    // set this to a valid value for CurrentTemperature
    if (currentValue < 0) {
      currentValue = 0;
    } else if (currentValue > 1000) {
      currentValue = 1000;
    }
    this.platform.log.debug('%s - Get Voc Density: %d', this.accessory.displayName, currentValue);
    return currentValue;
  }
}
