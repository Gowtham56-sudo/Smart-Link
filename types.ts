export interface User {
  uid: string;
  name: string;
  email: string;
}

export interface Device {
  id: string;
  name:string;
  type: 'light' | 'fan';
  isOn: boolean;
}

export interface Room {
  id: string;
  name: string;
  devices: Device[];
}

export interface Home {
  id: string;
  name: string;
  rooms: Room[];
}

export interface VoltageDataPoint {
    name: string;
    voltage: number;
}