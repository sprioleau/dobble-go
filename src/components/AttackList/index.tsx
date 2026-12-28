import { ATTACK_KINDS, ATTACKS, CLEAR_OUT } from "@/game/attacks";
import AttackBadge from "../AttackBadge";
import styles from "./index.module.scss";

export default function AttackList() {
	return (
		<ul className={`text ${styles.list}`}>
			{ATTACK_KINDS.map((kind) => (
				<li key={kind}>
					<AttackBadge
						kind={kind}
						size={48}
					/>
					<div>
						<b>{ATTACKS[kind].name}</b>
						{ATTACKS[kind].description} <i>{ATTACKS[kind].stronger}</i>
					</div>
				</li>
			))}
			<li>
				<AttackBadge
					kind="clear"
					size={48}
				/>
				<div>
					<b>{CLEAR_OUT.name}</b>
					{CLEAR_OUT.description} <i>This one helps you.</i>
				</div>
			</li>
		</ul>
	);
}
