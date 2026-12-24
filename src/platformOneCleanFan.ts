import { Service, PlatformAccessory, CharacteristicValue } from 'homebridge';
import { DaikinApi } from './daikinapi.js';
import { AccessoryContext } from './types.js';
import { DaikinOnePlusPlatform } from './platform.js';
import { assertWritten } from './writeResult.js';

/**
 * One Clean Fan
 * Fan can either be on (clean requested for 3 hours) or off
 */
export class DaikinOnePlusOneCleanFan {
  private service: Service;

  public constructor(
    private readonly platform: DaikinOnePlusPlatform,
    private readonly accessory: PlatformAccessory<AccessoryContext>,
    private readonly deviceId: string,
    private readonly daikinApi: DaikinApi,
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

    this.daikinApi.addListener(this.deviceId, this.updateValues.bind(this));
  }

  private updateValues() {
    this.service.updateCharacteristic(this.platform.Characteristic.Active, this.handleActiveGet());
  }

  /**
   * Handle requests to get the current value of the "Active" characteristic
   */
  private handleActiveGet() {
    const currentState = this.daikinApi.getOneCleanFanActive(this.deviceId)
      ? this.platform.Characteristic.Active.ACTIVE
      : this.platform.Characteristic.Active.INACTIVE;
    this.platform.log.debug('%s - Get OneClean Fan State: %s', this.accessory.displayName, currentState);
    return currentState;
  }

  /**
   * Handle requests to set the "Active" characteristic
   */
  private async handleActiveSet(value: CharacteristicValue) {
    this.platform.log.debug('%s - Set OneClean Fan State: %s', this.accessory.displayName, value);
    assertWritten(
      this.platform,
      await this.daikinApi.setOneCleanFanActive(this.deviceId, value === this.platform.Characteristic.Active.ACTIVE),
    );
  }
}
