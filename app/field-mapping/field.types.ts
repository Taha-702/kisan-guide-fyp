export interface Coordinate {
  lat: number;
  lng: number;
}

export interface FieldData {
  id: string;
  name: string;
  boundary: Coordinate[];
  area: number; // in acres
  perimeter: number; // in meters
  status: 'draft' | 'saved';
}
