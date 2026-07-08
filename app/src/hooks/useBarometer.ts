import { useEffect } from 'react';
import { usePressureStore } from '../store/usePressureStore';
import { useContributionStore } from '../store/useContributionStore';

export const useBarometer = () => {
  const currentPressure = usePressureStore((state) => state.currentPressure);
  const incrementLocalLiveTicks = useContributionStore((state) => state.incrementLocalLiveTicks);

  useEffect(() => {
    if (currentPressure) {
      incrementLocalLiveTicks();
    }
  }, [currentPressure, incrementLocalLiveTicks]);

  return { currentPressure };
};
