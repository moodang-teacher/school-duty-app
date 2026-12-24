export default function SchoolLogo({ className = 'block h-auto w-48 max-w-full' }: { className?: string }) {
  return (
    <img
      src="/images/ITI_logo.svg"
      alt="인천직업전문학교"
      width={628}
      height={99}
      className={className}
    />
  );
}
