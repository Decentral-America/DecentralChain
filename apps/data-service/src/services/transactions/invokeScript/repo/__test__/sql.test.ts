import { knex } from 'knex';
import sql from '../pg/sql';
import filters from '../pg/sql/filters';

const filterValues = [
  {
    dapp: '3N92gNUHh6jnZmZtdgECTm3cNAZb1Zei6Ve',
  },
  {
    function: 'deposit',
  },
  {
    dapp: 'b3N92gNUHh6jnZmZtdgECTm3cNAZb1Zei6Ve',
    function: 'deposit',
  },
];

describe('Sql search by type-specific filters', () => {
  it('supports dapp filter', () => {
    expect(sql.search(filterValues[0])).toMatchSnapshot();
  });

  it('supports function filter', () => {
    expect(sql.search(filterValues[1])).toMatchSnapshot();
  });

  it('supports dapp and function filters', () => {
    expect(sql.search(filterValues[2])).toMatchSnapshot();
  });
});

describe('Sql dapp filter with hostile input', () => {
  const pg = knex({ client: 'pg' });
  const payloads = ["x' or '1'='1", "x'; drop table txs_10; --", "x\\'; drop table txs_10; --"];
  const literal = (v: string) => pg.raw('?', [v]).toString();

  it.each(payloads)('keeps %s out of the SQL text, as a binding only', (payload) => {
    const { sql: text, bindings } = filters.dapp(payload)(pg('txs_16')).toSQL();

    expect(text).not.toContain(payload);
    expect(text).not.toContain('drop table');
    expect(bindings).toEqual([payload, payload]);
  });

  it.each(payloads)('escapes %s in the final query', (payload) => {
    const query = sql.search({ dapp: payload, limit: 10, sort: 'desc' });

    expect(query).not.toContain(`'${payload}'`);
    expect(query.split(literal(payload))).toHaveLength(3);
  });
});
