import { useAlertStore } from '../store/useAlertStore';

export const useAlerts = () => {
  const activeAlerts = useAlertStore(state => state.activeAlerts);
  return { activeAlerts };
};
