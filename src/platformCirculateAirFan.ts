import { Service, PlatformAccessory, CharacteristicValue } from 'homebridge';
import { DaikinApi } from './daikinapi.js';
import { AccessoryContext, FanCirculateMode, ThermostatData } from './types.js';
import { DaikinOnePlusPlatform } from './platform.js';
import { assertWritten } from './writeResult.js';

/**
 * Circulate Air Fan
 * Fan can be off, always on, or follow its thermostat schedule
 * Speed can be set to low, med, or high where the transport supports it
 */
export class DaikinOnePlusCirculateAirFan {
  private service: Service;
  private reportedTargetState?: number;
  private pendingWrite = Promise.resolve();

  public constructor(
    private readonly platform: DaikinOnePlusPlatform,
    private readonly accessory: PlatformAccessory<AccessoryContext>,
    private readonly deviceId: string,
    private readonly daikinApi: DaikinApi,
  ) {
    // set accessory information
    this.accessory
      .getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'Daikin')
      .setCharacteristic(this.platform.Characteristic.Model, accessory.context.device.model)
      .setCharacteristic(this.platform.Characteristic.SerialNumber, accessory.context.device.id)
      .setCharacteristic(this.platform.Characteristic.FirmwareRevision, accessory.context.device.firmwareVersion);

    // you can create multiple services for each accessory
    this.service = this.accessory.getService(this.platform.Service.Fanv2) || this.accessory.addService(this.platform.Service.Fanv2);

    // set the service name, this is what is displayed as the default name on the Home app
    this.service.setCharacteristic(this.platform.Characteristic.Name, accessory.displayName);

    this.service
      .getCharacteristic(this.platform.Characteristic.Active)
      .onGet(() => {
        this.daikinApi.updateNow();
        return this.handleActiveGet();
      })
      .onSet(this.handleActiveSet.bind(this));

    this.service
      .getCharacteristic(this.platform.Characteristic.TargetFanState)
      .onGet(this.handleTargetStateGet.bind(this))
      .onSet(this.handleTargetStateSet.bind(this));

    if (this.daikinApi.capabilities.circulateFanSpeed) {
      this.service
        .getCharacteristic(this.platform.Characteristic.RotationSpeed)
        .setProps({ minValue: 0, maxValue: 3, minStep: 1 })
        .onGet(() => {
          this.daikinApi.updateNow();
          return this.handleSpeedGet();
        })
        .onSet(this.handleSpeedSet.bind(this));
    } else if (this.service.testCharacteristic(this.platform.Characteristic.RotationSpeed)) {
      this.service.removeCharacteristic(this.service.getCharacteristic(this.platform.Characteristic.RotationSpeed));
    }

    this.daikinApi.addListener(this.deviceId, this.updateValues.bind(this));
  }

  private updateValues(data: ThermostatData) {
    this.service.updateCharacteristic(this.platform.Characteristic.Active, this.handleActiveGet());
    if (this.daikinApi.capabilities.circulateFanSpeed) {
      this.service.updateCharacteristic(this.platform.Characteristic.RotationSpeed, this.handleSpeedGet());
    }
    const mode = data.fanCirculate;
    if (mode === FanCirculateMode.SCHEDULE || mode === FanCirculateMode.ALWAYS_ON || mode === FanCirculateMode.OFF) {
      const { AUTO, MANUAL } = this.platform.Characteristic.TargetFanState;
      this.reportedTargetState = mode === FanCirculateMode.SCHEDULE ? AUTO : MANUAL;
      this.service.updateCharacteristic(this.platform.Characteristic.TargetFanState, this.reportedTargetState);
    }
  }

  /**
   * Handle requests to get the current value of the "Active" characteristic
   */
  private handleActiveGet() {
    const currentState = this.daikinApi.getCirculateAirFanActive(this.deviceId)
      ? this.platform.Characteristic.Active.ACTIVE
      : this.platform.Characteristic.Active.INACTIVE;
    this.platform.log.debug('%s - Get Circulate Air Fan State: %s', this.accessory.displayName, currentState);
    return currentState;
  }

  /**
   * Handle requests to set the "Active" characteristic
   */
  private async handleActiveSet(value: CharacteristicValue) {
    this.platform.log.debug('%s - Set Circulate Air Fan State: %s', this.accessory.displayName, value);
    await this.write(() => this.daikinApi.setCirculateAirFanActive(this.deviceId, value === this.platform.Characteristic.Active.ACTIVE));
  }

  private handleTargetStateGet(): number {
    if (this.reportedTargetState === undefined) {
      throw new this.platform.api.hap.HapStatusError(this.platform.api.hap.HAPStatus.SERVICE_COMMUNICATION_FAILURE);
    }
    return this.reportedTargetState;
  }

  private async handleTargetStateSet(value: CharacteristicValue) {
    const { AUTO, MANUAL } = this.platform.Characteristic.TargetFanState;
    if (value !== AUTO && value !== MANUAL) {
      throw new this.platform.api.hap.HapStatusError(this.platform.api.hap.HAPStatus.INVALID_VALUE_IN_REQUEST);
    }
    const mode = value === AUTO ? FanCirculateMode.SCHEDULE : FanCirculateMode.ALWAYS_ON;
    await this.write(() => this.daikinApi.setCirculateAirFanMode(this.deviceId, mode));
  }

  /**
   * Handle requests to get the current value of the "Rotation Speed" characteristic
   */
  private handleSpeedGet() {
    let currentSpeed = 0;
    const currentState = this.daikinApi.getCirculateAirFanActive(this.deviceId);
    if (currentState) {
      const rawSpeed = this.daikinApi.getCirculateAirFanSpeed(this.deviceId);
      switch (rawSpeed) {
        case 1: //med
          currentSpeed = 2;
          break;
        case 2: //high
          currentSpeed = 3;
          break;
        default: //low
          currentSpeed = 1;
          break;
      }
    }
    this.platform.log.debug('%s - Get Circulate Air Fan Speed: %d', this.accessory.displayName, currentSpeed);
    return currentSpeed;
  }

  /**
   * Handle requests to set the "Rotation Speed" characteristic
   */
  private async handleSpeedSet(value: CharacteristicValue) {
    this.platform.log.debug('%s - Set Circulate Air Fan Speed: %s', this.accessory.displayName, value);
    const newSpeed = Number(value) - 1;
    await this.write(() => this.daikinApi.setCirculateAirFanSpeed(this.deviceId, newSpeed));
  }

  private async write(request: () => Promise<boolean>) {
    // HomeKit can set Active, target mode, and speed together. Keep these writes in arrival order.
    const previous = this.pendingWrite;
    let release!: () => void;
    this.pendingWrite = new Promise<void>(resolve => {
      release = resolve;
    });
    await previous;
    try {
      assertWritten(this.platform, await request());
    } finally {
      release();
    }
  }
}
