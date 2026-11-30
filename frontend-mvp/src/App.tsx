import {
	ChangeEventHandler,
	FormEventHandler,
	useCallback,
	useRef,
	useState,
} from "react";
import styles from "./App.module.css";
import {
	Label,
	TextInput,
	Text,
	Icon,
	Button,
	Card,
	Flex,
	Loader,
} from "@gravity-ui/uikit";
import axios from "axios";
import { CircleInfo, Xmark } from "@gravity-ui/icons";
import {
	buildFormData,
	CheckResult,
	criteria,
	DEFAULT_API_URL,
	runCheck,
} from "./checks";

const API_URL = import.meta.env.VITE_API_URL || DEFAULT_API_URL;

export const App: React.FC = () => {
	const [url, setUrl] = useState("");
	const [file, setFile] = useState<File | null>(null);
	const inputFileRef = useRef<HTMLInputElement | null>(null);
	const [selected, setSelected] = useState<string[]>([]);
	const [results, setResults] = useState<Record<string, CheckResult>>({});

	const loading = Object.values(results).some(r => r.state === "loading");

	const fileChangeHandler = useCallback<ChangeEventHandler<HTMLInputElement>>(
		event => {
			const files = event.target.files;
			setFile(files?.[0] ?? null);
		},
		[]
	);

	const toggle = useCallback((name: string) => {
		setSelected(prev =>
			prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]
		);
	}, []);

	const submitHandler = useCallback<FormEventHandler>(
		async event => {
			event.preventDefault();

			const chosen = criteria.filter(c => selected.includes(c.name));
			// Результаты прошлого запуска убираются: они относятся к другим данным.
			setResults(
				Object.fromEntries(chosen.map(c => [c.name, { state: "loading" }]))
			);
			const formData = buildFormData(url, file);

			await Promise.all(
				chosen.map(async ({ name, endpoint }) => {
					const result = await runCheck(() =>
						axios.post(`${API_URL}${endpoint}`, formData)
					);
					setResults(prev => ({ ...prev, [name]: result }));
				})
			);
		},
		[file, url, selected]
	);

	const removeFile = useCallback(() => {
		if (!inputFileRef.current) {
			return;
		}
		setFile(null);
		inputFileRef.current.value = "";
	}, []);

	return (
		<div className={styles.container}>
			<Text variant="header-2" className={styles.title}>
				Проверка котировочных сессий
			</Text>
			<form className={styles.form} onSubmit={submitHandler}>
				<TextInput
					value={url}
					onUpdate={value => setUrl(value)}
					label="URL-адрес котировочной сессии"
					placeholder="https://zakupki.mos.ru/auction/<номер>"
				/>
				<div className={styles.fileField}>
					{file && (
						<Button onClick={removeFile} title="Убрать файл">
							<Icon data={Xmark} />
						</Button>
					)}
					<label htmlFor="inputFile" className={styles.filePicker}>
						<input
							ref={inputFileRef}
							id="inputFile"
							type="file"
							accept=".doc,.docx"
							hidden
							onChange={fileChangeHandler}
						/>
						{!file && (
							<Label className={styles.inputFileLabel} size="m">
								Загрузить файл
							</Label>
						)}
						<Text ellipsis>{file?.name}</Text>
					</label>
				</div>
				<Card className={styles.checkboxes}>
					{criteria.map(({ name }) => (
						<Flex gap={2} key={name}>
							<input
								id={name}
								type="checkbox"
								checked={selected.includes(name)}
								onChange={() => toggle(name)}
							/>
							<label htmlFor={name}>{name}</label>
						</Flex>
					))}
				</Card>

				<Button
					type="submit"
					view="action"
					size="l"
					loading={loading}
					disabled={!url.trim() || selected.length === 0}
				>
					Проверить
				</Button>
			</form>
			<div className={styles.checks}>
				{criteria.map(({ name }) => {
					const result = results[name];
					return (
						<Card className={styles.check} key={name}>
							<div className={styles.checkStatus}>
								{result?.state === "loading" ? (
									<Loader size="s" />
								) : result?.state === "answered" ? (
									<Icon data={CircleInfo} />
								) : result?.state === "failed" ? (
									<Icon data={Xmark} className={styles.failed} />
								) : null}
							</div>
							<div>
								<div>{name}</div>
								{result && result.state !== "loading" && (
									<Text
										className={styles.checkText}
										color={result.state === "failed" ? "danger" : "secondary"}
									>
										{result.text}
									</Text>
								)}
							</div>
						</Card>
					);
				})}
			</div>
		</div>
	);
};
