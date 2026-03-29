import React, { createContext, useContext } from 'react';

const SubCtx = createContext({ active: true });
export const useSubscription = () => useContext(SubCtx);

// Always active — Glenn (admin) bypasses subscription check
export default function SubscriptionGate({ children }) {
  return (
    <SubCtx.Provider value={{ active: true }}>
      {children}
    </SubCtx.Provider>
  );
}
