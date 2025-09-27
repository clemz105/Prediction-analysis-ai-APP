// src/components/ChartWrapper.jsx
import React, { forwardRef } from 'react';
import { Chart } from 'react-chartjs-2';

const ChartWrapper = forwardRef(({ type, data, options }, ref) => {
  return (
    <Chart
      ref={ref}
      type={type}
      data={data}
      options={options}
    />
  );
});

ChartWrapper.displayName = 'ChartWrapper';

export default ChartWrapper;