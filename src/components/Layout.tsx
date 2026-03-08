import React from 'react';
import { Outlet, useOutletContext } from 'react-router-dom';

const Layout: React.FC = () => {
  const context = useOutletContext();
  return <Outlet context={context} />;
};

export default Layout;
