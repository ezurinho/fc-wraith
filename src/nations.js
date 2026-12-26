// Every country of the world: all 211 FIFA members plus countries outside FIFA.
// Flag colors are simple game colors. Crests are original drawings. Player names are made up.

export const CONFEDERATIONS = [
  { id: 'UEFA', name: 'EUROPE', short: 'EUROPE' },
  { id: 'CONMEBOL', name: 'SOUTH AMERICA', short: 'S. AMERICA' },
  { id: 'CONCACAF', name: 'NORTH & CENTRAL AMERICA', short: 'N. AMERICA' },
  { id: 'CAF', name: 'AFRICA', short: 'AFRICA' },
  { id: 'AFC', name: 'ASIA', short: 'ASIA' },
  { id: 'OFC', name: 'OCEANIA', short: 'OCEANIA' },
];

// [name, code, confederation, overall, primary, secondary, accent]
const ROWS = [
  // UEFA - Europe (55)
  ['Albania', 'ALB', 'UEFA', 73, '#e41e20', '#000000', '#ffffff'],
  ['Andorra', 'AND', 'UEFA', 62, '#10069f', '#fedf00', '#d0103a'],
  ['Armenia', 'ARM', 'UEFA', 70, '#d90012', '#0033a0', '#f2a800'],
  ['Austria', 'AUT', 'UEFA', 81, '#ed2939', '#ffffff', '#000000'],
  ['Azerbaijan', 'AZE', 'UEFA', 70, '#00b5e2', '#ef3340', '#509e2f'],
  ['Belarus', 'BLR', 'UEFA', 71, '#c8313e', '#4aa657', '#ffffff'],
  ['Belgium', 'BEL', 'UEFA', 85, '#000000', '#fdda24', '#ef3340'],
  ['Bosnia and Herzegovina', 'BIH', 'UEFA', 75, '#002f6c', '#fecb00', '#ffffff'],
  ['Bulgaria', 'BUL', 'UEFA', 72, '#ffffff', '#00966e', '#d62612'],
  ['Croatia', 'CRO', 'UEFA', 85, '#ff0000', '#ffffff', '#171796'],
  ['Cyprus', 'CYP', 'UEFA', 70, '#ffffff', '#d57800', '#4e5b31'],
  ['Czechia', 'CZE', 'UEFA', 78, '#d7141a', '#ffffff', '#11457e'],
  ['Denmark', 'DEN', 'UEFA', 82, '#c60c30', '#ffffff', '#000000'],
  ['England', 'ENG', 'UEFA', 90, '#ffffff', '#ce1124', '#1a3a8f'],
  ['Estonia', 'EST', 'UEFA', 69, '#0072ce', '#000000', '#ffffff'],
  ['Faroe Islands', 'FRO', 'UEFA', 64, '#ffffff', '#0065bf', '#ef3340'],
  ['Finland', 'FIN', 'UEFA', 74, '#ffffff', '#003580', '#000000'],
  ['France', 'FRA', 'UEFA', 91, '#0055a4', '#ffffff', '#ef4135'],
  ['Georgia', 'GEO', 'UEFA', 74, '#ffffff', '#ff0000', '#000000'],
  ['Germany', 'GER', 'UEFA', 87, '#000000', '#dd0000', '#ffce00'],
  ['Gibraltar', 'GIB', 'UEFA', 62, '#ffffff', '#da000c', '#000000'],
  ['Greece', 'GRE', 'UEFA', 77, '#0d5eaf', '#ffffff', '#000000'],
  ['Hungary', 'HUN', 'UEFA', 77, '#cd2a3e', '#ffffff', '#436f4d'],
  ['Iceland', 'ISL', 'UEFA', 74, '#02529c', '#ffffff', '#dc1e35'],
  ['Israel', 'ISR', 'UEFA', 74, '#ffffff', '#0038b8', '#000000'],
  ['Italy', 'ITA', 'UEFA', 85, '#009246', '#ffffff', '#ce2b37'],
  ['Kazakhstan', 'KAZ', 'UEFA', 69, '#00afca', '#fec50c', '#000000'],
  ['Kosovo', 'KVX', 'UEFA', 72, '#244aa5', '#d0a650', '#ffffff'],
  ['Latvia', 'LVA', 'UEFA', 69, '#9e3039', '#ffffff', '#000000'],
  ['Liechtenstein', 'LIE', 'UEFA', 60, '#002b7f', '#ce1126', '#ffd83d'],
  ['Lithuania', 'LTU', 'UEFA', 69, '#fdb913', '#006a44', '#c1272d'],
  ['Luxembourg', 'LUX', 'UEFA', 70, '#ed2939', '#ffffff', '#00a1de'],
  ['Malta', 'MLT', 'UEFA', 65, '#ffffff', '#cf142b', '#000000'],
  ['Moldova', 'MDA', 'UEFA', 69, '#0046ae', '#ffd200', '#cc092f'],
  ['Montenegro', 'MNE', 'UEFA', 72, '#c40308', '#d4af3a', '#000000'],
  ['Netherlands', 'NED', 'UEFA', 87, '#f36c21', '#ffffff', '#21468b'],
  ['North Macedonia', 'MKD', 'UEFA', 72, '#d20000', '#ffe600', '#000000'],
  ['Northern Ireland', 'NIR', 'UEFA', 72, '#00843d', '#ffffff', '#000000'],
  ['Norway', 'NOR', 'UEFA', 80, '#ba0c2f', '#ffffff', '#00205b'],
  ['Poland', 'POL', 'UEFA', 79, '#ffffff', '#dc143c', '#000000'],
  ['Portugal', 'POR', 'UEFA', 88, '#006600', '#ff0000', '#ffd700'],
  ['Republic of Ireland', 'IRL', 'UEFA', 76, '#169b62', '#ffffff', '#ff883e'],
  ['Romania', 'ROU', 'UEFA', 75, '#002b7f', '#fcd116', '#ce1126'],
  ['Russia', 'RUS', 'UEFA', 78, '#ffffff', '#0039a6', '#d52b1e'],
  ['San Marino', 'SMR', 'UEFA', 58, '#ffffff', '#5eb6e4', '#000000'],
  ['Scotland', 'SCO', 'UEFA', 78, '#005eb8', '#ffffff', '#000000'],
  ['Serbia', 'SRB', 'UEFA', 79, '#c6363c', '#0c4076', '#ffffff'],
  ['Slovakia', 'SVK', 'UEFA', 74, '#ffffff', '#0b4ea2', '#ee1c25'],
  ['Slovenia', 'SVN', 'UEFA', 74, '#ffffff', '#005da4', '#ed1c24'],
  ['Spain', 'ESP', 'UEFA', 91, '#aa151b', '#f1bf00', '#ffffff'],
  ['Sweden', 'SWE', 'UEFA', 79, '#006aa7', '#fecc00', '#000000'],
  ['Switzerland', 'SUI', 'UEFA', 82, '#d52b1e', '#ffffff', '#000000'],
  ['Türkiye', 'TUR', 'UEFA', 79, '#e30a17', '#ffffff', '#000000'],
  ['Ukraine', 'UKR', 'UEFA', 79, '#0057b7', '#ffd700', '#ffffff'],
  ['Wales', 'WAL', 'UEFA', 77, '#c8102e', '#ffffff', '#00b140'],
  // CONMEBOL - South America (10)
  ['Argentina', 'ARG', 'CONMEBOL', 91, '#74acdf', '#ffffff', '#f6b40e'],
  ['Bolivia', 'BOL', 'CONMEBOL', 72, '#d52b1e', '#f9e300', '#007a33'],
  ['Brazil', 'BRA', 'CONMEBOL', 89, '#ffdf00', '#009c3b', '#002776'],
  ['Chile', 'CHI', 'CONMEBOL', 78, '#d52b1e', '#ffffff', '#0039a6'],
  ['Colombia', 'COL', 'CONMEBOL', 84, '#fcd116', '#003893', '#ce1126'],
  ['Ecuador', 'ECU', 'CONMEBOL', 80, '#ffdd00', '#034ea2', '#ed1c24'],
  ['Paraguay', 'PAR', 'CONMEBOL', 78, '#d52b1e', '#ffffff', '#0038a8'],
  ['Peru', 'PER', 'CONMEBOL', 76, '#d91023', '#ffffff', '#000000'],
  ['Uruguay', 'URU', 'CONMEBOL', 84, '#0038a8', '#ffffff', '#fcd116'],
  ['Venezuela', 'VEN', 'CONMEBOL', 75, '#ffcc00', '#00247d', '#cf142b'],
  // CONCACAF - North and Central America (35)
  ['Anguilla', 'AIA', 'CONCACAF', 56, '#012169', '#ffffff', '#ce1126'],
  ['Antigua and Barbuda', 'ATG', 'CONCACAF', 62, '#ce1126', '#000000', '#0072c6'],
  ['Aruba', 'ARU', 'CONCACAF', 60, '#418fde', '#f9e814', '#ef3340'],
  ['Bahamas', 'BAH', 'CONCACAF', 61, '#00778b', '#ffc72c', '#000000'],
  ['Barbados', 'BRB', 'CONCACAF', 62, '#00267f', '#ffc726', '#000000'],
  ['Belize', 'BLZ', 'CONCACAF', 62, '#003f87', '#ce1126', '#ffffff'],
  ['Bermuda', 'BER', 'CONCACAF', 62, '#ce1126', '#012169', '#ffffff'],
  ['British Virgin Islands', 'VGB', 'CONCACAF', 55, '#012169', '#ffffff', '#6da9dd'],
  ['Canada', 'CAN', 'CONCACAF', 78, '#ff0000', '#ffffff', '#000000'],
  ['Cayman Islands', 'CAY', 'CONCACAF', 57, '#012169', '#ffffff', '#ce1126'],
  ['Costa Rica', 'CRC', 'CONCACAF', 75, '#002b7f', '#ffffff', '#ce1126'],
  ['Cuba', 'CUB', 'CONCACAF', 68, '#002a8f', '#ffffff', '#cf142b'],
  ['Curaçao', 'CUW', 'CONCACAF', 66, '#002b7f', '#f9e814', '#ffffff'],
  ['Dominica', 'DMA', 'CONCACAF', 58, '#006b3f', '#fcd116', '#000000'],
  ['Dominican Republic', 'DOM', 'CONCACAF', 68, '#002d62', '#ce1126', '#ffffff'],
  ['El Salvador', 'SLV', 'CONCACAF', 70, '#0f47af', '#ffffff', '#000000'],
  ['Grenada', 'GRN', 'CONCACAF', 61, '#ce1126', '#fcd116', '#007a5e'],
  ['Guatemala', 'GUA', 'CONCACAF', 70, '#4997d0', '#ffffff', '#000000'],
  ['Guyana', 'GUY', 'CONCACAF', 63, '#009e49', '#fcd116', '#ce1126'],
  ['Haiti', 'HAI', 'CONCACAF', 70, '#00209f', '#d21034', '#ffffff'],
  ['Honduras', 'HON', 'CONCACAF', 72, '#0073cf', '#ffffff', '#000000'],
  ['Jamaica', 'JAM', 'CONCACAF', 74, '#000000', '#fed100', '#009b3a'],
  ['Mexico', 'MEX', 'CONCACAF', 81, '#006847', '#ffffff', '#ce1126'],
  ['Montserrat', 'MSR', 'CONCACAF', 55, '#012169', '#ffffff', '#ce1126'],
  ['Nicaragua', 'NCA', 'CONCACAF', 66, '#0067c6', '#ffffff', '#000000'],
  ['Panama', 'PAN', 'CONCACAF', 75, '#005293', '#d21034', '#ffffff'],
  ['Puerto Rico', 'PUR', 'CONCACAF', 64, '#ed0000', '#ffffff', '#0050f0'],
  ['Saint Kitts and Nevis', 'SKN', 'CONCACAF', 62, '#009e49', '#ce1126', '#000000'],
  ['Saint Lucia', 'LCA', 'CONCACAF', 60, '#65cfff', '#fcd116', '#000000'],
  ['Saint Vincent and the Grenadines', 'VIN', 'CONCACAF', 60, '#009e60', '#fcd116', '#002b7f'],
  ['Suriname', 'SUR', 'CONCACAF', 66, '#377e3f', '#ffffff', '#b40a2d'],
  ['Trinidad and Tobago', 'TRI', 'CONCACAF', 68, '#ce1126', '#ffffff', '#000000'],
  ['Turks and Caicos Islands', 'TCA', 'CONCACAF', 54, '#012169', '#ffffff', '#ce1126'],
  ['United States', 'USA', 'CONCACAF', 81, '#ffffff', '#b22234', '#3c3b6e'],
  ['US Virgin Islands', 'VIR', 'CONCACAF', 55, '#ffffff', '#002b7f', '#ce1126'],
  // CAF - Africa (54)
  ['Algeria', 'ALG', 'CAF', 79, '#006233', '#ffffff', '#d21034'],
  ['Angola', 'ANG', 'CAF', 72, '#ce1126', '#000000', '#f9d616'],
  ['Benin', 'BEN', 'CAF', 70, '#008751', '#fcd116', '#e8112d'],
  ['Botswana', 'BOT', 'CAF', 66, '#6da9dd', '#000000', '#ffffff'],
  ['Burkina Faso', 'BFA', 'CAF', 74, '#ef2b2d', '#009e49', '#fcd116'],
  ['Burundi', 'BDI', 'CAF', 66, '#ce1126', '#1eb53a', '#ffffff'],
  ['Cabo Verde', 'CPV', 'CAF', 72, '#003893', '#ffffff', '#cf2027'],
  ['Cameroon', 'CMR', 'CAF', 78, '#007a5e', '#ce1126', '#fcd116'],
  ['Central African Republic', 'CTA', 'CAF', 64, '#003082', '#ffffff', '#d21034'],
  ['Chad', 'CHA', 'CAF', 62, '#002664', '#fecb00', '#c60c30'],
  ['Comoros', 'COM', 'CAF', 66, '#3a75c4', '#ffc61e', '#ce1126'],
  ['Congo', 'CGO', 'CAF', 68, '#009543', '#fbde4a', '#dc241f'],
  ['Congo DR', 'COD', 'CAF', 76, '#007fff', '#f7d618', '#ce1021'],
  ["Côte d'Ivoire", 'CIV', 'CAF', 79, '#f77f00', '#ffffff', '#009e60'],
  ['Djibouti', 'DJI', 'CAF', 58, '#6ab2e7', '#12ad2b', '#ffffff'],
  ['Egypt', 'EGY', 'CAF', 79, '#ce1126', '#ffffff', '#000000'],
  ['Equatorial Guinea', 'EQG', 'CAF', 68, '#3e9a00', '#ffffff', '#e32118'],
  ['Eritrea', 'ERI', 'CAF', 60, '#12ad2b', '#4189dd', '#ea0437'],
  ['Eswatini', 'SWZ', 'CAF', 62, '#3e5eb9', '#ffd900', '#b10c0c'],
  ['Ethiopia', 'ETH', 'CAF', 68, '#078930', '#fcdd09', '#da121a'],
  ['Gabon', 'GAB', 'CAF', 70, '#009e60', '#fcd116', '#3a75c4'],
  ['Gambia', 'GAM', 'CAF', 68, '#ce1126', '#0c1c8c', '#3a7728'],
  ['Ghana', 'GHA', 'CAF', 77, '#006b3f', '#fcd116', '#ce1126'],
  ['Guinea', 'GUI', 'CAF', 72, '#ce1126', '#fcd116', '#009460'],
  ['Guinea-Bissau', 'GNB', 'CAF', 66, '#ce1126', '#fcd116', '#009e49'],
  ['Kenya', 'KEN', 'CAF', 68, '#000000', '#bb0000', '#006600'],
  ['Lesotho', 'LES', 'CAF', 60, '#00209f', '#ffffff', '#009543'],
  ['Liberia', 'LBR', 'CAF', 64, '#bf0a30', '#ffffff', '#002868'],
  ['Libya', 'LBY', 'CAF', 68, '#e70013', '#000000', '#239e46'],
  ['Madagascar', 'MAD', 'CAF', 68, '#ffffff', '#fc3d32', '#007e3a'],
  ['Malawi', 'MWI', 'CAF', 64, '#000000', '#ce1126', '#339e35'],
  ['Mali', 'MLI', 'CAF', 77, '#14b53a', '#fcd116', '#ce1126'],
  ['Mauritania', 'MTN', 'CAF', 68, '#006233', '#ffc400', '#d01c1f'],
  ['Mauritius', 'MRI', 'CAF', 60, '#ea2839', '#1a206d', '#ffd500'],
  ['Morocco', 'MAR', 'CAF', 84, '#c1272d', '#006233', '#ffffff'],
  ['Mozambique', 'MOZ', 'CAF', 66, '#009739', '#000000', '#ffd100'],
  ['Namibia', 'NAM', 'CAF', 66, '#003580', '#d21034', '#009543'],
  ['Niger', 'NIG', 'CAF', 66, '#e05206', '#ffffff', '#0db02b'],
  ['Nigeria', 'NGA', 'CAF', 79, '#008751', '#ffffff', '#000000'],
  ['Rwanda', 'RWA', 'CAF', 66, '#20603d', '#fad201', '#00a1de'],
  ['Sao Tome and Principe', 'STP', 'CAF', 58, '#12ad2b', '#ffce00', '#d21034'],
  ['Senegal', 'SEN', 'CAF', 80, '#00853f', '#fdef42', '#e31b23'],
  ['Seychelles', 'SEY', 'CAF', 58, '#003f87', '#fcd856', '#d62828'],
  ['Sierra Leone', 'SLE', 'CAF', 66, '#1eb53a', '#ffffff', '#0072c6'],
  ['Somalia', 'SOM', 'CAF', 58, '#4189dd', '#ffffff', '#000000'],
  ['South Africa', 'RSA', 'CAF', 76, '#007a4d', '#ffb612', '#000000'],
  ['South Sudan', 'SSD', 'CAF', 62, '#078930', '#ffffff', '#da121a'],
  ['Sudan', 'SDN', 'CAF', 66, '#d21034', '#ffffff', '#000000'],
  ['Tanzania', 'TAN', 'CAF', 68, '#1eb53a', '#00a3dd', '#000000'],
  ['Togo', 'TOG', 'CAF', 68, '#006a4e', '#ffce00', '#d21034'],
  ['Tunisia', 'TUN', 'CAF', 77, '#e70013', '#ffffff', '#000000'],
  ['Uganda', 'UGA', 'CAF', 70, '#000000', '#fcdc04', '#d90000'],
  ['Zambia', 'ZAM', 'CAF', 70, '#198a00', '#ef7d00', '#000000'],
  ['Zimbabwe', 'ZIM', 'CAF', 68, '#006400', '#ffd200', '#d40000'],
  // AFC - Asia (46)
  ['Afghanistan', 'AFG', 'AFC', 60, '#000000', '#d32011', '#007a36'],
  ['Australia', 'AUS', 'AFC', 77, '#ffcd00', '#00843d', '#000000'],
  ['Bahrain', 'BHR', 'AFC', 70, '#ce1126', '#ffffff', '#000000'],
  ['Bangladesh', 'BAN', 'AFC', 60, '#006a4e', '#f42a41', '#ffffff'],
  ['Bhutan', 'BHU', 'AFC', 56, '#ffcc33', '#ff4e12', '#ffffff'],
  ['Brunei Darussalam', 'BRU', 'AFC', 56, '#f7e017', '#000000', '#ffffff'],
  ['Cambodia', 'CAM', 'AFC', 58, '#032ea1', '#e00025', '#ffffff'],
  ['China PR', 'CHN', 'AFC', 70, '#de2910', '#ffde00', '#ffffff'],
  ['Chinese Taipei', 'TPE', 'AFC', 58, '#000095', '#fe0000', '#ffffff'],
  ['Guam', 'GUM', 'AFC', 54, '#be002f', '#002b7f', '#ffffff'],
  ['Hong Kong', 'HKG', 'AFC', 66, '#de2910', '#ffffff', '#000000'],
  ['India', 'IND', 'AFC', 69, '#ff9933', '#ffffff', '#138808'],
  ['Indonesia', 'IDN', 'AFC', 70, '#ce1126', '#ffffff', '#000000'],
  ['Iran', 'IRN', 'AFC', 80, '#239f40', '#ffffff', '#da0000'],
  ['Iraq', 'IRQ', 'AFC', 74, '#ce1126', '#ffffff', '#000000'],
  ['Japan', 'JPN', 'AFC', 81, '#ffffff', '#bc002d', '#000000'],
  ['Jordan', 'JOR', 'AFC', 73, '#007a3d', '#ce1126', '#ffffff'],
  ['DPR Korea', 'PRK', 'AFC', 68, '#024fa2', '#ed1c27', '#ffffff'],
  ['Korea Republic', 'KOR', 'AFC', 80, '#ffffff', '#cd2e3a', '#0047a0'],
  ['Kuwait', 'KUW', 'AFC', 68, '#007a3d', '#ce1126', '#ffffff'],
  ['Kyrgyzstan', 'KGZ', 'AFC', 66, '#e8112d', '#ffef00', '#ffffff'],
  ['Laos', 'LAO', 'AFC', 58, '#ce1126', '#002868', '#ffffff'],
  ['Lebanon', 'LIB', 'AFC', 68, '#ed1c24', '#ffffff', '#00a651'],
  ['Macau', 'MAC', 'AFC', 54, '#00785e', '#ffffff', '#ffde00'],
  ['Malaysia', 'MAS', 'AFC', 66, '#cc0001', '#010066', '#ffcc00'],
  ['Maldives', 'MDV', 'AFC', 58, '#d21034', '#007e3a', '#ffffff'],
  ['Mongolia', 'MNG', 'AFC', 56, '#c4272f', '#015197', '#f9cf02'],
  ['Myanmar', 'MYA', 'AFC', 62, '#fecb00', '#34b233', '#ea2839'],
  ['Nepal', 'NEP', 'AFC', 60, '#dc143c', '#003893', '#ffffff'],
  ['Oman', 'OMA', 'AFC', 72, '#ffffff', '#db161b', '#008000'],
  ['Pakistan', 'PAK', 'AFC', 58, '#01411c', '#ffffff', '#000000'],
  ['Palestine', 'PLE', 'AFC', 68, '#000000', '#ffffff', '#007a3d'],
  ['Philippines', 'PHI', 'AFC', 64, '#0038a8', '#ce1126', '#fcd116'],
  ['Qatar', 'QAT', 'AFC', 75, '#8a1538', '#ffffff', '#000000'],
  ['Saudi Arabia', 'KSA', 'AFC', 76, '#006c35', '#ffffff', '#000000'],
  ['Singapore', 'SIN', 'AFC', 64, '#ed2939', '#ffffff', '#000000'],
  ['Sri Lanka', 'SRI', 'AFC', 58, '#8d2029', '#ffb700', '#00534e'],
  ['Syria', 'SYR', 'AFC', 70, '#ce1126', '#ffffff', '#000000'],
  ['Tajikistan', 'TJK', 'AFC', 68, '#cc0000', '#ffffff', '#006600'],
  ['Thailand', 'THA', 'AFC', 71, '#a51931', '#f4f5f8', '#2d2a4a'],
  ['Timor-Leste', 'TLS', 'AFC', 56, '#dc241f', '#ffc726', '#000000'],
  ['Turkmenistan', 'TKM', 'AFC', 64, '#00843d', '#ffffff', '#d22630'],
  ['United Arab Emirates', 'UAE', 'AFC', 74, '#00732f', '#ffffff', '#ff0000'],
  ['Uzbekistan', 'UZB', 'AFC', 74, '#0099b5', '#ffffff', '#1eb53a'],
  ['Vietnam', 'VIE', 'AFC', 72, '#da251d', '#ffff00', '#ffffff'],
  ['Yemen', 'YEM', 'AFC', 62, '#ce1126', '#ffffff', '#000000'],
  // OFC - Oceania (11)
  ['American Samoa', 'ASA', 'OFC', 52, '#00205b', '#ffffff', '#ef3340'],
  ['Cook Islands', 'COK', 'OFC', 54, '#00205b', '#ffffff', '#009e49'],
  ['Fiji', 'FIJ', 'OFC', 64, '#68bceb', '#ffffff', '#000000'],
  ['New Caledonia', 'NCL', 'OFC', 62, '#002395', '#ed2939', '#ffffff'],
  ['New Zealand', 'NZL', 'OFC', 72, '#ffffff', '#000000', '#c8102e'],
  ['Papua New Guinea', 'PNG', 'OFC', 60, '#ce1126', '#000000', '#fcd116'],
  ['Samoa', 'SAM', 'OFC', 56, '#002b7f', '#ce1126', '#ffffff'],
  ['Solomon Islands', 'SOL', 'OFC', 58, '#0051ba', '#215b33', '#fcd116'],
  ['Tahiti', 'TAH', 'OFC', 60, '#ffffff', '#ce1126', '#000000'],
  ['Tonga', 'TGA', 'OFC', 54, '#c10000', '#ffffff', '#000000'],
  ['Vanuatu', 'VAN', 'OFC', 58, '#d21034', '#009543', '#fcd116'],
  // Countries outside FIFA (8)
  ['Monaco', 'MON', 'UEFA', 60, '#ce1126', '#ffffff', '#000000'],
  ['Vatican City', 'VAT', 'UEFA', 50, '#ffe000', '#ffffff', '#000000'],
  ['Marshall Islands', 'MHL', 'OFC', 50, '#003893', '#ffffff', '#dd7500'],
  ['Kiribati', 'KIR', 'OFC', 50, '#ce1126', '#fcd116', '#003f87'],
  ['Tuvalu', 'TUV', 'OFC', 50, '#5b97b1', '#fcd116', '#ffffff'],
  ['Micronesia', 'FSM', 'OFC', 50, '#75b2dd', '#ffffff', '#000000'],
  ['Nauru', 'NRU', 'OFC', 50, '#002170', '#ffb20f', '#ffffff'],
  ['Palau', 'PLW', 'OFC', 50, '#4aadd6', '#ffde00', '#ffffff'],
];

const FIRST = ['Leo', 'Max', 'Kai', 'Ari', 'Nico', 'Sami', 'Theo', 'Hugo', 'Remy', 'Tate', 'Finn', 'Cole', 'Otis', 'Dax', 'Ivo', 'Nils', 'Sven', 'Bram', 'Lars', 'Noel', 'Jude', 'Eli', 'Rory', 'Milo', 'Zed', 'Juno', 'Rook', 'Nox'];
const LAST = ['Vale', 'Mercer', 'Hale', 'Pike', 'Vanta', 'Crane', 'Rowen', 'Bell', 'Shore', 'Marlow', 'Frost', 'Alder', 'Kole', 'Vint', 'Berg', 'Sol', 'Luz', 'Rey', 'Mar', 'Cielo', 'Clair', 'Rue', 'Lune', 'Vin', 'Fleur', 'Moss', 'Ash', 'Glen', 'Fern', 'Thorn', 'Stone', 'Redd', 'Forge', 'Iron', 'Flint', 'Reef', 'Tide', 'Cove', 'Blue', 'Wave', 'Hill', 'Gold', 'Sun', 'Crest', 'Dawn', 'Gale', 'Bolt', 'Cloud', 'Rain', 'Thunder', 'Park', 'Old', 'Arch', 'Gate'];

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function rngFor(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function slug(name) {
  return name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function playersFor(name) {
  const rng = rngFor(hashStr(name));
  const out = [];
  const used = new Set();
  let guard = 0;
  while (out.length < 5 && guard++ < 200) {
    const full = `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`;
    if (used.has(full)) continue;
    used.add(full);
    out.push(full);
  }
  return out;
}

const GK_COLORS = ['#ff7a1a', '#2bd4c4', '#ffe14d', '#7b5cff', '#3ddc84', '#ff5fa2', '#4cc9f0', '#f472b6'];
const PATTERNS = ['solid', 'stripes', 'sash', 'hoops', 'halves'];

export const NATIONS = ROWS.map((r, i) => {
  const [name, code, conf, ovr, primary, secondary, accent] = r;
  const id = slug(name);
  return {
    id,
    name,
    short: code,
    code,
    conf,
    city: name,
    crest: `n-${code.toLowerCase()}`,
    pattern: PATTERNS[i % PATTERNS.length],
    colors: {
      primary,
      secondary,
      shorts: secondary,
      socks: primary,
      accent,
      gk: GK_COLORS[i % GK_COLORS.length],
      gk2: '#111827',
    },
    rating: {
      att: ovr + ((i * 7) % 3) - 1,
      mid: ovr + ((i * 11) % 3) - 1,
      def: ovr + ((i * 13) % 3) - 1,
    },
    players: playersFor(name),
  };
});

export function nationsInConf(conf) {
  return NATIONS.filter((n) => n.conf === conf);
}
