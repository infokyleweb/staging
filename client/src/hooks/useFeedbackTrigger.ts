// Global state for feedback trigger
let globalFeedbackTrigger: {
  isTriggered: boolean;
  logoutCallback: (() => void) | null;
  listeners: Set<(state: any) => void>;
} = {
  isTriggered: false,
  logoutCallback: null,
  listeners: new Set(),
};

export const feedbackTriggerStore = {
  getState: () => globalFeedbackTrigger,
  
  triggerFeedback: (callback: () => void) => {
    globalFeedbackTrigger.isTriggered = true;
    globalFeedbackTrigger.logoutCallback = callback;
    globalFeedbackTrigger.listeners.forEach(listener => listener(globalFeedbackTrigger));
  },
  
  resetTrigger: () => {
    globalFeedbackTrigger.isTriggered = false;
    globalFeedbackTrigger.logoutCallback = null;
    globalFeedbackTrigger.listeners.forEach(listener => listener(globalFeedbackTrigger));
  },
  
  subscribe: (listener: (state: any) => void) => {
    globalFeedbackTrigger.listeners.add(listener);
    return () => globalFeedbackTrigger.listeners.delete(listener);
  }
};

export const useFeedbackTrigger = () => {
  return {
    isTriggered: globalFeedbackTrigger.isTriggered,
    logoutCallback: globalFeedbackTrigger.logoutCallback,
    triggerFeedback: feedbackTriggerStore.triggerFeedback,
    resetTrigger: feedbackTriggerStore.resetTrigger,
  };
};