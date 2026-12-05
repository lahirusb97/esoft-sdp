import { existsSync } from 'node:fs';
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { databaseOptions } from './options.js';

if (existsSync('.env')) process.loadEnvFile('.env');

export default new DataSource(databaseOptions((key) => process.env[key]));
