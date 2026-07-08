export class DifferentialPrivacy {
  /**
   * @param pressure - Raw pressure in hPa
   * @param epsilon - Privacy budget (1.0 is standard for this use case)
   * @param sensitivity - Max change one individual can cause (0.5 hPa)
   */
  static addNoise(pressure: number, epsilon = 1.0, sensitivity = 0.5): number {
    const b = sensitivity / epsilon; // Scale parameter
    // Generate Laplace noise: -b * sign(U) * ln(1 - 2|U|) where U is uniform random [-0.5, 0.5]
    const u = Math.random() - 0.5;
    const noise = -b * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
    
    // Round to 1 decimal place to match sensor precision and payload schema
    return Math.round((pressure + noise) * 10) / 10; 
  }
}
