export default function SpecGuardLogo({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M14 2.5L24.5 7.2V14.8C24.5 20.6 19.9 24.9 14 26.5C8.1 24.9 3.5 20.6 3.5 14.8V7.2L14 2.5Z"
        stroke="#58a6ff"
        strokeWidth="1.6"
        fill="rgba(31, 111, 235, 0.14)"
      />
      <path
        d="M14 7.2L19.8 11.4L14 19.8L8.2 11.4L14 7.2Z"
        stroke="#a8c7fa"
        strokeWidth="1.35"
        fill="rgba(88, 166, 255, 0.12)"
      />
      <circle cx="14" cy="12.6" r="2" fill="#3fb950" />
    </svg>
  );
}
