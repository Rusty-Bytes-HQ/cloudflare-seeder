/**
 * Custom error classes for the seeder
 */

export class ConfigError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "ConfigError";
	}
}

export class WranglerError extends Error {
	constructor(message: string, public exitCode?: number) {
		super(message);
		this.name = "WranglerError";
	}
}

export class ConversionError extends Error {
	constructor(message: string, public cause?: Error) {
		super(message);
		this.name = "ConversionError";
	}
}

export class FileSystemError extends Error {
	constructor(message: string, public cause?: Error) {
		super(message);
		this.name = "FileSystemError";
	}
}
