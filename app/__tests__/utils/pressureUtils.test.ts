import { hPaToInHg } from '../../src/utils/pressureUtils';
describe("Pressure Utils", () => {
  it("should convert hPa to InHg correctly", () => {
    expect(hPaToInHg(1013.25)).toBeCloseTo(29.92, 1);
  });
});
