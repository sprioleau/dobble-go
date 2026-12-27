import Image from "next/image";

export default function Logo({ className }: { className?: string }) {
	return (
		<Image
			className={className}
			src="/images/logo.svg"
			alt="Dobble Go Logo"
			width={514}
			height={254}
			priority
		/>
	);
}
