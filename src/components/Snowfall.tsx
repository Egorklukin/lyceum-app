import { useWinter } from "../WinterContext";
import "./Snowfall.css";

const SNOWFLAKE_COUNT = 50;

function generateSnowflakes() {
  return Array.from({ length: SNOWFLAKE_COUNT }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 5,
    duration: 3 + Math.random() * 4,
    size: 8 + Math.random() * 16,
    opacity: 0.4 + Math.random() * 0.6,
  }));
}

const snowflakes = generateSnowflakes();

export function Snowfall() {
  const { isWinter } = useWinter();

  if (!isWinter) return null;

  return (
    <div className="Snowfall">
      {snowflakes.map((flake) => (
        <div
          key={flake.id}
          className="Snowfall__flake"
          style={{
            left: `${flake.left}%`,
            animationDelay: `${flake.delay}s`,
            animationDuration: `${flake.duration}s`,
            fontSize: `${flake.size}px`,
            opacity: flake.opacity,
          }}
        >
          ❄
        </div>
      ))}
    </div>
  );
}
