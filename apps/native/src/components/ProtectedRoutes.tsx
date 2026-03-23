import React from "react";
import RequireAuth from "./RequireAuth";

const ProtectedRoutes: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <RequireAuth>
    {children}
  </RequireAuth>
);

export default ProtectedRoutes;
