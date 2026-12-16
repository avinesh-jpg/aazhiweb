import { useLocation } from 'react-router-dom';

const SNOWFLAKES = [
  { left: '3%', size: '14px', duration: '9s', delay: '0s', char: '❄' },
  { left: '8%', size: '18px', duration: '12s', delay: '2s', char: '❅' },
  { left: '13%', size: '12px', duration: '8s', delay: '4s', char: '❆' },
  { left: '19%', size: '16px', duration: '11s', delay: '1s', char: '❄' },
  { left: '25%', size: '13px', duration: '10s', delay: '3.5s', char: '❅' },
  { left: '31%', size: '17px', duration: '13s', delay: '0.5s', char: '❄' },
  { left: '37%', size: '14px', duration: '9.5s', delay: '5s', char: '❆' },
  { left: '43%', size: '19px', duration: '11.5s', delay: '2.5s', char: '❄' },
  { left: '49%', size: '12px', duration: '8.5s', delay: '1.5s', char: '❅' },
  { left: '55%', size: '16px', duration: '12.5s', delay: '4.5s', char: '❄' },
  { left: '61%', size: '14px', duration: '10.5s', delay: '0.8s', char: '❆' },
  { left: '67%', size: '18px', duration: '13.5s', delay: '3s', char: '❄' },
  { left: '73%', size: '13px', duration: '9s', delay: '2.2s', char: '❅' },
  { left: '79%', size: '17px', duration: '11s', delay: '4.2s', char: '❄' },
  { left: '85%', size: '15px', duration: '10s', delay: '1.2s', char: '❆' },
  { left: '91%', size: '18px', duration: '12s', delay: '3.8s', char: '❄' },
  { left: '96%', size: '13px', duration: '9.2s', delay: '0.4s', char: '❅' },
];

const ChristmasDecorations = () => {
  const { pathname } = useLocation();
  const isChristmasPage = decodeURIComponent(pathname).toLowerCase().includes('christmas');

  // Show snowfall on the home page and Christmas subcategory/collection pages
  if (pathname !== '/' && !isChristmasPage) return null;

  return (
    <>
      <style>{`
        @keyframes aazhi-snow-fall {
          0% { transform: translateY(-10vh) translateX(0); }
          100% { transform: translateY(105vh) translateX(20px); }
        }
        .aazhi-snowflake {
          position: fixed;
          top: -10px;
          color: #ffffff;
          font-weight: 900;
          text-shadow: 0 0 3px rgba(30, 27, 75, 0.85), 0 1px 5px rgba(30, 27, 75, 0.65);
          pointer-events: none;
          z-index: 50;
          animation: aazhi-snow-fall linear infinite;
        }
      `}</style>

      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            className="aazhi-snowflake select-none"
            style={{
              left: flake.left,
              fontSize: flake.size,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
            }}
          >
            {flake.char}
          </span>
        ))}
      </div>
    </>
  );
};

export default ChristmasDecorations;
