export type DeviceType = 'SMARTWATCH' | 'SMART_SCALE' | 'PHONE' | 'CHEST_STRAP';

export interface IntegrationProvider {
    id: string;
    type: DeviceType;
    vendor: string;
    name: string;
}

export interface ConnectedDevice {
    id: string;
    user_id: string;
    type: DeviceType;
    vendor: string;
    model: string;
    connected_at: string;
}
