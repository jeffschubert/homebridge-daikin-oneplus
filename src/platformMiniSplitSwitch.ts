import { Service, PlatformAccessory, CharacteristicValue } from 'homebridge';
import { DaikinApi } from './daikinapi.js';
import { AccessoryContext } from './types.js';
import { DaikinOnePlusPlatform } from './platform.js';

export type MiniSplitOption = 'econoMode' | 'powerfulMode';

/**
 * Mini Split Option Switch
 * Turns a mini split's econo or powerful operation on and off. Both are independent of the
 * operating mode, so HomeKit's thermostat has no place for them. The unit can also change them
 * on its own or from its remote; the switch follows on the next refresh.
 */
export class DaikinOnePlusMiniSplitSwitch {
  private service: Service;

  public constructor(
    private readonly platform: DaikinOnePlusPlatform,
    private readonly accessory: PlatformAccessory<AccessoryContext>,
    private readonly deviceId: string,
    private readonly daikinApi: DaikinApi,
    private readonly option: MiniSplitOption,
  ) {
    // set accessory information
    this.accessory
      .getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'Daikin')
      .setCharacteristic(this.platform.Characteristic.Model, accessory.context.device.model)
      .setCharacteristic(this.platform.Characteristic.SerialNumber, accessory.context.device.id)
      .setCharacteristic(this.platform.Characteristic.FirmwareRevision, accessory.context.device.firmwareVersion);

    // you can create multiple services for each accessory
    this.service = this.accessory.getService(this.platform.Service.Switch) || this.accessory.addService(this.platform.Service.Switch);

    // set the service name, this is what is displayed as the default name on the Home app
    this.service.setCharacteristic(this.platform.Characteristic.Name, accessory.displayName);

    this.service
      .getCharacteristic(this.platform.Characteristic.On)
      .onGet(() => {
        this.daikinApi.updateNow();
        return this.handleCurrentStateGet();
      })
      .onSet(this.handleCurrentStateSet.bind(this));

    this.daikinApi.addListener(this.deviceId, this.updateValues.bind(this));
  }

  private updateValues() {
    this.service.updateCharacteristic(this.platform.Characteristic.On, this.handleCurrentStateGet());
  }

  /**
   * Handle requests to get the current value of the "On" characteristic
   */
  private handleCurrentStateGet(): boolean {
    const currentState =
      this.option === 'econoMode' ? this.daikinApi.getEconoMode(this.deviceId) : this.daikinApi.getPowerfulMode(this.deviceId);
    this.platform.log.debug('%s - Get %s: %s', this.accessory.displayName, this.option, currentState);
    return currentState;
  }

  /**
   * Handle requests to set the "On" characteristic
   */
  private async handleCurrentStateSet(value: CharacteristicValue) {
    this.platform.log.debug('%s - Set %s: %s', this.accessory.displayName, this.option, value);
    if (this.option === 'econoMode') {
      await this.daikinApi.setEconoMode(this.deviceId, !!value);
    } else {
      await this.daikinApi.setPowerfulMode(this.deviceId, !!value);
    }
  }
}
