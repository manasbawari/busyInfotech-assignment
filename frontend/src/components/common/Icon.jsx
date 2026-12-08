export default function Icon({ name, size = '1rem', sx = {}, ...rest }) {
  return (
    <i
      className={`fi ${name}`}
      aria-hidden="true"
      style={{
        fontSize: size,
        lineHeight: 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...sx,
      }}
      {...rest}
    />
  );
}
