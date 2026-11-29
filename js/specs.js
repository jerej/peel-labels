// Label sheet specifications. All measurements in inches, US Letter (8.5 x 11).
// left/top = distance from page edge to the first label's edge.
// hPitch/vPitch = distance from one label's left/top edge to the next one's.
// Verify any new spec with the calibration page before trusting it.

export const SPECS = {
  '18163': {
    id: '18163',
    name: 'Shipping labels 2" x 4"',
    equivalents: ['5163', '8163', '5263', '5523', '8463', '15513', '18863', '48163', '55163', '58163', '95910'],
    page: { w: 8.5, h: 11 },
    cols: 2, rows: 5,
    w: 4, h: 2,
    left: 0.17, top: 0.5,
    hPitch: 4.16, vPitch: 2,
    radius: 0.1,
    fontPt: 14,
  },
  '5160': {
    id: '5160',
    name: 'Address labels 1" x 2-5/8"',
    equivalents: ['8160', '18160', '5260', '5520', '8460', '15660', '18260', '28660'],
    page: { w: 8.5, h: 11 },
    cols: 3, rows: 10,
    w: 2.625, h: 1,
    left: 0.1875, top: 0.5,
    hPitch: 2.75, vPitch: 1,
    radius: 0.06,
    fontPt: 9,
  },
  '5167': {
    id: '5167',
    name: 'Return address 1/2" x 1-3/4"',
    equivalents: ['8167', '18167', '5267', '8667'],
    page: { w: 8.5, h: 11 },
    cols: 4, rows: 20,
    w: 1.75, h: 0.5,
    left: 0.28125, top: 0.5,
    hPitch: 2.0625, vPitch: 0.5,
    radius: 0.05,
    fontPt: 6,
  },
  '5164': {
    id: '5164',
    name: 'Shipping labels 3-1/3" x 4"',
    equivalents: ['8164', '18164', '5264', '5524', '8464'],
    page: { w: 8.5, h: 11 },
    cols: 2, rows: 3,
    w: 4, h: 3.333,
    left: 0.15625, top: 0.5,
    hPitch: 4.1875, vPitch: 3.333,
    radius: 0.1,
    fontPt: 16,
  },
};

export const DEFAULT_SPEC = '18163';

// Brother MFC-L3750CDW guidance, from Brother's "Load and Print on Labels in the
// Manual Feed Slot" support page for this model.
export const PRINTERS = {
  'brother-mfc-l3750cdw': {
    id: 'brother-mfc-l3750cdw',
    name: 'Brother MFC-L3750CDW',
    steps: [
      'Open the back cover (the face-up output tray) so the sheet takes the straight path.',
      'Open the manual feed slot cover on the front and slide the guides to the sheet width.',
      'Insert ONE label sheet, printing side facing UP, top edge first, until the roller grabs it.',
      'In the print dialog: paper size Letter, scale 100% (Actual size), margins None.',
      'If the dialog offers it, set media type to Labels and paper source to Manual.',
    ],
    note: 'The sheet comes out the back. Let it cool a moment before peeling.',
  },
  'generic': {
    id: 'generic',
    name: 'Other printer',
    steps: [
      'Load one label sheet. Print the calibration page first to learn which side faces up.',
      'In the print dialog: paper size Letter, scale 100% (Actual size), margins None.',
    ],
    note: '',
  },
};
