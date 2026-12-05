import { DefaultNamingStrategy, NamingStrategyInterface } from 'typeorm';

const snake = (s: string) =>
  s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();

export class SnakeNamingStrategy
  extends DefaultNamingStrategy
  implements NamingStrategyInterface
{
  override columnName(
    propertyName: string,
    customName: string | undefined,
    prefixes: string[],
  ): string {
    return snake([...prefixes, customName || propertyName].join('_'));
  }

  // Every foreign key here points at an id, so name it "<thing>_id".
  override joinColumnName(relationName: string): string {
    return snake(`${relationName}_id`);
  }

  override joinTableColumnName(tableName: string): string {
    return snake(`${tableName}_id`);
  }
}
