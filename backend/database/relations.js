// The six specification dimensions a product can have. Each one is a lookup table plus a join
// table. Identifiers below are constants, so they are safe to interpolate into SQL.
//   key      property in product responses        field   property in create/update bodies
//   filter   query parameter in /api/search      category label in /api/detail/options
module.exports = [
  { key: 'switches', field: 'prod_switch', filter: 'switch', category: 'Switch', table: 'Switch', id: 'switch_id', name: 'switch_type', join: 'ProductSwitch' },
  { key: 'cases', field: 'prod_case', filter: 'case', category: 'CaseTable', table: 'CaseTable', id: 'case_id', name: 'case_type', join: 'ProductCase' },
  { key: 'keylangs', field: 'prod_keylang', filter: 'keylang', category: 'Keylang', table: 'Keylang', id: 'key_lang_id', name: 'key_lang_name', join: 'ProductKeylang' },
  { key: 'sizes', field: 'prod_size', filter: 'size', category: 'Size', table: 'Size', id: 'size_id', name: 'size_type', join: 'ProductSize' },
  { key: 'connections', field: 'prod_connection', filter: 'connection', category: 'Connection', table: 'Connection', id: 'connection_id', name: 'connection_type', join: 'ProductConnection' },
  { key: 'colors', field: 'prod_color', filter: 'color', category: 'Color', table: 'Color', id: 'color_id', name: 'color_name', join: 'ProductColor' },
];
