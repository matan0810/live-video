/** A programme a station also publishes as recordings: its name, and its feed at the host. */
export interface Program {
  title: string;
  feed: string;
}

const KAN = '23f697a0-7e6a-4e96-a223-a82c00962b12';
const ARMY_RADIO = '6dcbc33f-1fb6-49de-9ae2-ad8a00c01523';
const FM103 = '178d72a7-a889-4132-8008-a5cc014ed109';

/**
 * Stations' recorded programmes, by station id: the broadcasters' own public podcast feeds,
 * all at one host (Omny). Only programmes the station itself broadcasts.
 */
export const STATION_PROGRAMS: Readonly<Record<string, readonly Program[]>> = {
  'radio-kan-bet': [
    {
      title: 'עד הקצה',
      feed: `${KAN}/eb6dbda2-3808-406b-a9ce-b47900a119e0/11751990-9d44-4ebc-9a43-b47900a11df5`,
    },
    {
      title: 'תוכניות מיוחדות',
      feed: `${KAN}/8e105dcf-4c83-4c5c-a9d4-ac4d009cfa58/46903b5f-bc10-45ee-b048-ac4d009f10ee`,
    },
  ],
  'radio-kan-tarbut': [
    {
      title: 'גם כן תרבות',
      feed: `${KAN}/a34f9fe5-d862-4a0e-bb6f-a919008d5a5c/f92f3786-f979-4266-a3a5-a919008d5a62`,
    },
    {
      title: 'מה שכרוך',
      feed: `${KAN}/d6c192cb-ecb0-4573-9fef-a919008d59f9/6d3c3571-7eef-4da2-a396-a919008d59fd`,
    },
    {
      title: 'שלושה שיודעים',
      feed: `${KAN}/1870742d-7e8b-424f-b3ed-a919008d58e8/5e84154a-096c-459d-b4af-a919008d58ec`,
    },
    {
      title: 'המעבדה',
      feed: `${KAN}/304b2cf5-dea9-4263-8a33-a919008d5a41/a82055c0-d8eb-4780-b6bb-a919008d5a42`,
    },
  ],
  'radio-kan-moreshet': [
    {
      title: 'מנדי ביתאן',
      feed: `${KAN}/58a18d86-3160-4a4f-ad63-ae6700a205e2/c9776359-2fa6-4ffe-ba8c-ae6700a37605`,
    },
  ],
  'radio-kan-88': [
    {
      title: 'ספיישל 88',
      feed: `${KAN}/96330a1f-eab4-4ecb-ba00-a919008d5a07/085fc623-8310-4bdd-8465-a919008d5a07`,
    },
    {
      title: 'הנבחרים של כאן 88',
      feed: `${KAN}/a2e05236-482f-4581-9f8f-b1b700713f79/04e250fa-9bc0-4aac-b27b-b1b7007247e6`,
    },
  ],
  'radio-galei-zahal': [
    {
      title: 'קטעים משידור',
      feed: `${ARMY_RADIO}/031bb697-72dd-44a4-92f3-ae52009bdf05/2bc413ef-617e-4d79-b74c-ae5200a2096a`,
    },
    {
      title: 'החזית הכלכלית',
      feed: `${ARMY_RADIO}/efdfd3a6-cada-4963-820d-b0d400c87042/b3fefd54-21f3-4f0a-9b6f-b0d400cc4c1e`,
    },
    {
      title: 'טוב שבאתם',
      feed: `${ARMY_RADIO}/21b1861a-97dc-4b77-aa78-b37e00aa8557/448df74d-ec61-4d57-a4d0-b38901513c55`,
    },
    {
      title: 'יומן החוץ',
      feed: `${ARMY_RADIO}/db206e97-4829-4540-b17d-b1b7005f5825/cfc54d25-17e1-48c6-9605-b1b7006152bb`,
    },
    {
      title: 'יומן השטח',
      feed: `${ARMY_RADIO}/01e2790c-87ff-49af-9ca1-aecf007fb269/af61cd50-988d-4733-bcc9-aecf0081feaf`,
    },
  ],
  'radio-103fm': [
    {
      title: 'אוקו ואתאלי',
      feed: `${FM103}/0ff77cfa-006d-4c60-8658-b1ab00ac7f95/59fea618-17d2-4d9a-83dc-b1ab00acd209`,
    },
    {
      title: 'בן וינון',
      feed: `${FM103}/b15d993c-3f65-4b21-bdde-b1ab00a9d2d4/4adb2a1a-5b13-4a60-8293-b1ab00aa746c`,
    },
    {
      title: 'סג״ל וברקו',
      feed: `${FM103}/70b9dbd1-1145-4daa-ad6d-b1ab00ab51df/d7f009d3-e14c-46d1-a4f8-b1ab00abb1c6`,
    },
    {
      title: 'קרסו ובוזגלו',
      feed: `${FM103}/182bd2a0-3593-466c-b488-b23a00dce8fb/cc9df478-8d84-4e9d-9916-b23a00dcea66`,
    },
  ],
};

export function programsOf(stationId: string): readonly Program[] {
  return Object.hasOwn(STATION_PROGRAMS, stationId) ? (STATION_PROGRAMS[stationId] ?? []) : [];
}
