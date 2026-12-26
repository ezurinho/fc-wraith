// Real clubs from the top leagues of the world. All names are real. Crests are original drawings.
// Player names are made up (not real people). Ratings are simple game numbers.

export const LEAGUES = [
  { id: 'eng', name: 'PREMIER LEAGUE', country: 'England', short: 'ENGLAND', tier: 1, blurb: 'England. Fast, loud and full of stars.' },
  { id: 'esp', name: 'LA LIGA', country: 'Spain', short: 'SPAIN', tier: 1, blurb: 'Spain. Skill, speed and big nights.' },
  { id: 'ita', name: 'SERIE A', country: 'Italy', short: 'ITALY', tier: 1, blurb: 'Italy. Smart football and tight games.' },
  { id: 'ger', name: 'BUNDESLIGA', country: 'Germany', short: 'GERMANY', tier: 1, blurb: 'Germany. Goals, noise and full stands.' },
  { id: 'fra', name: 'LIGUE 1', country: 'France', short: 'FRANCE', tier: 1, blurb: 'France. Young legs and quick breaks.' },
  { id: 'por', name: 'PRIMEIRA LIGA', country: 'Portugal', short: 'PORTUGAL', tier: 2, blurb: 'Portugal. Brave clubs and loud derbies.' },
  { id: 'ned', name: 'EREDIVISIE', country: 'Netherlands', short: 'NETHERLANDS', tier: 2, blurb: 'Netherlands. Open games and fast wings.' },
  { id: 'bra', name: 'BRASILEIRAO', country: 'Brazil', short: 'BRAZIL', tier: 2, blurb: 'Brazil. Samba, skill and huge crowds.' },
  { id: 'arg', name: 'LIGA PROFESIONAL', country: 'Argentina', short: 'ARGENTINA', tier: 2, blurb: 'Argentina. Passion in every tackle.' },
  { id: 'usa', name: 'MLS', country: 'USA', short: 'USA', tier: 2, blurb: 'USA. New clubs and big shows.' },
  { id: 'mex', name: 'LIGA MX', country: 'Mexico', short: 'MEXICO', tier: 2, blurb: 'Mexico. Color, drums and late goals.' },
  { id: 'ksa', name: 'SAUDI PRO LEAGUE', country: 'Saudi Arabia', short: 'SAUDI', tier: 2, blurb: 'Saudi Arabia. Stars under the lights.' },
  { id: 'tur', name: 'SUPER LIG', country: 'Turkey', short: 'TURKEY', tier: 2, blurb: 'Turkey. Wild crowds and hot derbies.' },
  { id: 'bel', name: 'PRO LEAGUE', country: 'Belgium', short: 'BELGIUM', tier: 3, blurb: 'Belgium. Young talent and tight races.' },
  { id: 'sco', name: 'PREMIERSHIP', country: 'Scotland', short: 'SCOTLAND', tier: 3, blurb: 'Scotland. Old rivals and cold nights.' },
  { id: 'eng2', name: 'CHAMPIONSHIP', country: 'England', short: 'CHAMPIONSHIP', tier: 3, blurb: 'England second tier. Non-stop football.' },
];

// [name, short, city, league, overall, primary, secondary, pattern]
const ROWS = [
  // England - Premier League
  ['Arsenal', 'ARS', 'London', 'eng', 88, '#ef0107', '#ffffff', 'sash'],
  ['Aston Villa', 'AVL', 'Birmingham', 'eng', 84, '#670e36', '#95bfe5', 'halves'],
  ['Bournemouth', 'BOU', 'Bournemouth', 'eng', 80, '#da291c', '#000000', 'stripes'],
  ['Brentford', 'BRE', 'London', 'eng', 79, '#e30613', '#ffffff', 'stripes'],
  ['Brighton & Hove Albion', 'BHA', 'Brighton', 'eng', 80, '#0057b8', '#ffffff', 'stripes'],
  ['Chelsea', 'CHE', 'London', 'eng', 86, '#034694', '#ffffff', 'solid'],
  ['Coventry City', 'COV', 'Coventry', 'eng', 74, '#87ceeb', '#ffffff', 'stripes'],
  ['Crystal Palace', 'CRY', 'London', 'eng', 80, '#1b458f', '#c4122e', 'stripes'],
  ['Everton', 'EVE', 'Liverpool', 'eng', 78, '#003399', '#ffffff', 'solid'],
  ['Fulham', 'FUL', 'London', 'eng', 78, '#ffffff', '#000000', 'solid'],
  ['Hull City', 'HUL', 'Hull', 'eng', 73, '#f5a12d', '#000000', 'stripes'],
  ['Ipswich Town', 'IPS', 'Ipswich', 'eng', 74, '#3a64a3', '#ffffff', 'solid'],
  ['Leeds United', 'LEE', 'Leeds', 'eng', 78, '#ffffff', '#1d428a', 'solid'],
  ['Liverpool', 'LIV', 'Liverpool', 'eng', 89, '#c8102e', '#ffffff', 'solid'],
  ['Manchester City', 'MCI', 'Manchester', 'eng', 90, '#6cabdd', '#ffffff', 'solid'],
  ['Manchester United', 'MUN', 'Manchester', 'eng', 84, '#da291c', '#fbe122', 'solid'],
  ['Newcastle United', 'NEW', 'Newcastle', 'eng', 84, '#241f20', '#ffffff', 'stripes'],
  ['Nottingham Forest', 'NFO', 'Nottingham', 'eng', 81, '#dd0000', '#ffffff', 'solid'],
  ['Sunderland', 'SUN', 'Sunderland', 'eng', 76, '#eb172b', '#ffffff', 'stripes'],
  ['Tottenham Hotspur', 'TOT', 'London', 'eng', 84, '#ffffff', '#132257', 'solid'],
  // Spain - La Liga
  ['Alavés', 'ALA', 'Vitoria-Gasteiz', 'esp', 76, '#0761af', '#ffffff', 'stripes'],
  ['Athletic Bilbao', 'ATH', 'Bilbao', 'esp', 82, '#ee2523', '#ffffff', 'stripes'],
  ['Atlético Madrid', 'ATM', 'Madrid', 'esp', 86, '#cb3524', '#ffffff', 'stripes'],
  ['Barcelona', 'BAR', 'Barcelona', 'esp', 89, '#a50044', '#004d98', 'stripes'],
  ['Celta Vigo', 'CEL', 'Vigo', 'esp', 78, '#8ac3ee', '#ffffff', 'solid'],
  ['Deportivo A Coruña', 'DEP', 'A Coruña', 'esp', 74, '#0067b1', '#ffffff', 'stripes'],
  ['Elche', 'ELC', 'Elche', 'esp', 75, '#ffffff', '#05642c', 'solid'],
  ['Espanyol', 'ESP', 'Barcelona', 'esp', 76, '#007fc8', '#ffffff', 'stripes'],
  ['Getafe', 'GET', 'Getafe', 'esp', 76, '#005999', '#ffffff', 'solid'],
  ['Levante', 'LEV', 'Valencia', 'esp', 73, '#b4053f', '#004d98', 'stripes'],
  ['Málaga', 'MAL', 'Málaga', 'esp', 73, '#ffffff', '#004d98', 'stripes'],
  ['Osasuna', 'OSA', 'Pamplona', 'esp', 77, '#d91a21', '#0a346f', 'solid'],
  ['Racing Santander', 'RSA', 'Santander', 'esp', 74, '#ffffff', '#00843d', 'stripes'],
  ['Rayo Vallecano', 'RAY', 'Madrid', 'esp', 77, '#ffffff', '#e53027', 'sash'],
  ['Real Betis', 'BET', 'Seville', 'esp', 80, '#00954c', '#ffffff', 'stripes'],
  ['Real Madrid', 'RMA', 'Madrid', 'esp', 91, '#ffffff', '#febe10', 'solid'],
  ['Real Sociedad', 'RSO', 'San Sebastián', 'esp', 80, '#0067b1', '#ffffff', 'stripes'],
  ['Sevilla', 'SEV', 'Seville', 'esp', 79, '#ffffff', '#d81920', 'solid'],
  ['Valencia', 'VAL', 'Valencia', 'esp', 78, '#ffffff', '#f18e00', 'solid'],
  ['Villarreal', 'VIL', 'Villarreal', 'esp', 81, '#ffe667', '#005187', 'solid'],
  // Italy - Serie A
  ['Atalanta', 'ATA', 'Bergamo', 'ita', 83, '#1e71b8', '#000000', 'stripes'],
  ['Bologna', 'BOL', 'Bologna', 'ita', 80, '#a21c26', '#1a2f48', 'stripes'],
  ['Cagliari', 'CAG', 'Cagliari', 'ita', 75, '#b01018', '#002350', 'halves'],
  ['Como', 'COM', 'Como', 'ita', 78, '#003da5', '#ffffff', 'solid'],
  ['Fiorentina', 'FIO', 'Florence', 'ita', 80, '#482e92', '#ffffff', 'solid'],
  ['Frosinone', 'FRO', 'Frosinone', 'ita', 73, '#f9d616', '#0057b8', 'solid'],
  ['Genoa', 'GEN', 'Genoa', 'ita', 76, '#b41e25', '#002d62', 'halves'],
  ['Inter Milan', 'INT', 'Milan', 'ita', 88, '#0068a8', '#000000', 'stripes'],
  ['Juventus', 'JUV', 'Turin', 'ita', 85, '#ffffff', '#000000', 'stripes'],
  ['Lazio', 'LAZ', 'Rome', 'ita', 81, '#87d8f7', '#ffffff', 'solid'],
  ['Lecce', 'LEC', 'Lecce', 'ita', 74, '#f5d115', '#d71920', 'stripes'],
  ['AC Milan', 'MIL', 'Milan', 'ita', 85, '#fb090b', '#000000', 'stripes'],
  ['Monza', 'MNZ', 'Monza', 'ita', 73, '#e30613', '#ffffff', 'solid'],
  ['Napoli', 'NAP', 'Naples', 'ita', 86, '#12a0d7', '#ffffff', 'solid'],
  ['Parma', 'PAR', 'Parma', 'ita', 74, '#f7d417', '#003d7c', 'solid'],
  ['Roma', 'ROM', 'Rome', 'ita', 82, '#8e1f2f', '#f0bc42', 'solid'],
  ['Sassuolo', 'SAS', 'Sassuolo', 'ita', 75, '#00a752', '#000000', 'stripes'],
  ['Torino', 'TOR', 'Turin', 'ita', 77, '#8a1e03', '#ffffff', 'solid'],
  ['Udinese', 'UDI', 'Udine', 'ita', 76, '#000000', '#ffffff', 'stripes'],
  ['Venezia', 'VEN', 'Venice', 'ita', 73, '#f58220', '#00693e', 'solid'],
  // Germany - Bundesliga
  ['FC Augsburg', 'FCA', 'Augsburg', 'ger', 75, '#ba3733', '#46714d', 'solid'],
  ['Union Berlin', 'UNB', 'Berlin', 'ger', 77, '#eb1923', '#ffffff', 'solid'],
  ['Werder Bremen', 'SVW', 'Bremen', 'ger', 77, '#1d9053', '#ffffff', 'solid'],
  ['Borussia Dortmund', 'BVB', 'Dortmund', 'ger', 86, '#fde100', '#000000', 'solid'],
  ['SV Elversberg', 'ELV', 'Elversberg', 'ger', 72, '#000000', '#ffffff', 'stripes'],
  ['Eintracht Frankfurt', 'SGE', 'Frankfurt', 'ger', 82, '#e1000f', '#000000', 'solid'],
  ['SC Freiburg', 'SCF', 'Freiburg', 'ger', 79, '#000000', '#e2001a', 'solid'],
  ['Hamburger SV', 'HSV', 'Hamburg', 'ger', 76, '#0a3f86', '#000000', 'solid'],
  ['TSG Hoffenheim', 'HOF', 'Sinsheim', 'ger', 78, '#1961b5', '#ffffff', 'solid'],
  ['1. FC Köln', 'KOE', 'Cologne', 'ger', 76, '#ed1c24', '#ffffff', 'solid'],
  ['RB Leipzig', 'RBL', 'Leipzig', 'ger', 83, '#dd0741', '#ffffff', 'solid'],
  ['Bayer Leverkusen', 'B04', 'Leverkusen', 'ger', 85, '#e32219', '#000000', 'halves'],
  ['Mainz 05', 'M05', 'Mainz', 'ger', 77, '#c3141e', '#ffffff', 'solid'],
  ['Borussia Mönchengladbach', 'BMG', 'Mönchengladbach', 'ger', 78, '#ffffff', '#000000', 'solid'],
  ['Bayern Munich', 'FCB', 'Munich', 'ger', 90, '#dc052d', '#0066b2', 'solid'],
  ['SC Paderborn', 'SCP', 'Paderborn', 'ger', 72, '#005ca9', '#000000', 'solid'],
  ['Schalke 04', 'S04', 'Gelsenkirchen', 'ger', 74, '#004d9d', '#ffffff', 'solid'],
  ['VfB Stuttgart', 'VFB', 'Stuttgart', 'ger', 81, '#ffffff', '#e32219', 'solid'],
  // France - Ligue 1
  ['Angers', 'ANG', 'Angers', 'fra', 73, '#000000', '#ffffff', 'stripes'],
  ['Auxerre', 'AUX', 'Auxerre', 'fra', 74, '#ffffff', '#0055a4', 'solid'],
  ['Brest', 'BST', 'Brest', 'fra', 76, '#e30613', '#ffffff', 'solid'],
  ['Le Havre', 'HAC', 'Le Havre', 'fra', 73, '#0055a4', '#87ceeb', 'solid'],
  ['Le Mans', 'LEM', 'Le Mans', 'fra', 72, '#e30613', '#ffd700', 'solid'],
  ['Lens', 'RCL', 'Lens', 'fra', 79, '#ffd700', '#e30613', 'stripes'],
  ['Lille', 'LIL', 'Lille', 'fra', 81, '#e01e13', '#ffffff', 'solid'],
  ['Lorient', 'FCL', 'Lorient', 'fra', 74, '#f58220', '#000000', 'solid'],
  ['Lyon', 'OL', 'Lyon', 'fra', 82, '#ffffff', '#da001a', 'solid'],
  ['Marseille', 'OM', 'Marseille', 'fra', 83, '#2faee0', '#ffffff', 'solid'],
  ['Monaco', 'ASM', 'Monaco', 'fra', 82, '#e51b22', '#ffffff', 'halves'],
  ['Nice', 'NIC', 'Nice', 'fra', 79, '#e4022d', '#000000', 'stripes'],
  ['Paris FC', 'PFC', 'Paris', 'fra', 74, '#0055a4', '#ffffff', 'solid'],
  ['Paris Saint-Germain', 'PSG', 'Paris', 'fra', 90, '#004170', '#da291c', 'sash'],
  ['Rennes', 'REN', 'Rennes', 'fra', 79, '#e13327', '#000000', 'stripes'],
  ['Strasbourg', 'STR', 'Strasbourg', 'fra', 78, '#009fe3', '#ffffff', 'solid'],
  ['Toulouse', 'TFC', 'Toulouse', 'fra', 77, '#5f259f', '#ffffff', 'solid'],
  ['Troyes', 'TRO', 'Troyes', 'fra', 72, '#0055a4', '#ffffff', 'solid'],
  // Portugal - Primeira Liga
  ['Académico de Viseu', 'ACV', 'Viseu', 'por', 68, '#000000', '#ffffff', 'stripes'],
  ['Alverca', 'ALV', 'Alverca', 'por', 69, '#e30613', '#ffffff', 'solid'],
  ['Arouca', 'ARO', 'Arouca', 'por', 71, '#ffd700', '#000000', 'solid'],
  ['Benfica', 'BEN', 'Lisbon', 'por', 84, '#da291c', '#ffffff', 'solid'],
  ['Braga', 'BRA', 'Braga', 'por', 81, '#e30613', '#ffffff', 'solid'],
  ['Casa Pia', 'CPA', 'Lisbon', 'por', 69, '#000000', '#ffffff', 'halves'],
  ['Estoril', 'EST', 'Estoril', 'por', 72, '#ffd700', '#0055a4', 'solid'],
  ['Estrela Amadora', 'EAM', 'Amadora', 'por', 69, '#e30613', '#006600', 'stripes'],
  ['Famalicão', 'FAM', 'Famalicão', 'por', 74, '#ffffff', '#0055a4', 'solid'],
  ['Gil Vicente', 'GIL', 'Barcelos', 'por', 72, '#e30613', '#0055a4', 'solid'],
  ['Marítimo', 'MAR', 'Funchal', 'por', 69, '#006600', '#e30613', 'stripes'],
  ['Moreirense', 'MOR', 'Moreira de Cónegos', 'por', 72, '#006600', '#ffffff', 'stripes'],
  ['Nacional', 'NAC', 'Funchal', 'por', 69, '#000000', '#ffffff', 'stripes'],
  ['Porto', 'POR', 'Porto', 'por', 83, '#003893', '#ffffff', 'stripes'],
  ['Rio Ave', 'RIO', 'Vila do Conde', 'por', 70, '#006600', '#ffffff', 'stripes'],
  ['Santa Clara', 'SCL', 'Ponta Delgada', 'por', 72, '#e30613', '#ffffff', 'solid'],
  ['Sporting CP', 'SCP', 'Lisbon', 'por', 84, '#008057', '#ffffff', 'hoops'],
  ['Vitória de Guimarães', 'VSC', 'Guimarães', 'por', 75, '#ffffff', '#000000', 'solid'],
  // Netherlands - Eredivisie
  ['ADO Den Haag', 'ADO', 'The Hague', 'ned', 70, '#006633', '#ffd700', 'stripes'],
  ['Ajax', 'AJA', 'Amsterdam', 'ned', 82, '#ffffff', '#d2122e', 'solid'],
  ['AZ', 'AZ', 'Alkmaar', 'ned', 78, '#e30613', '#ffffff', 'solid'],
  ['Cambuur', 'CAM', 'Leeuwarden', 'ned', 68, '#ffd700', '#0055a4', 'stripes'],
  ['Excelsior', 'EXC', 'Rotterdam', 'ned', 69, '#e30613', '#000000', 'halves'],
  ['Feyenoord', 'FEY', 'Rotterdam', 'ned', 81, '#e30613', '#ffffff', 'halves'],
  ['Fortuna Sittard', 'FOR', 'Sittard', 'ned', 70, '#ffd700', '#006633', 'solid'],
  ['Go Ahead Eagles', 'GAE', 'Deventer', 'ned', 71, '#e30613', '#ffd700', 'stripes'],
  ['Groningen', 'GRO', 'Groningen', 'ned', 72, '#006633', '#ffffff', 'solid'],
  ['Heerenveen', 'HEE', 'Heerenveen', 'ned', 72, '#0055a4', '#ffffff', 'stripes'],
  ['NEC', 'NEC', 'Nijmegen', 'ned', 73, '#e30613', '#006633', 'solid'],
  ['PEC Zwolle', 'PEC', 'Zwolle', 'ned', 71, '#0055a4', '#ffffff', 'solid'],
  ['PSV', 'PSV', 'Eindhoven', 'ned', 83, '#e30613', '#ffffff', 'stripes'],
  ['Sparta Rotterdam', 'SPA', 'Rotterdam', 'ned', 71, '#e30613', '#ffffff', 'halves'],
  ['Telstar', 'TEL', 'Velsen', 'ned', 67, '#ffffff', '#000000', 'solid'],
  ['Twente', 'TWE', 'Enschede', 'ned', 77, '#e30613', '#ffffff', 'solid'],
  ['Utrecht', 'UTR', 'Utrecht', 'ned', 76, '#e30613', '#ffffff', 'sash'],
  ['Willem II', 'WIL', 'Tilburg', 'ned', 69, '#e30613', '#0055a4', 'stripes'],
  // Brazil - Serie A
  ['Athletico Paranaense', 'CAP', 'Curitiba', 'bra', 76, '#e30613', '#000000', 'stripes'],
  ['Atlético Mineiro', 'CAM', 'Belo Horizonte', 'bra', 81, '#000000', '#ffffff', 'stripes'],
  ['Bahia', 'BAH', 'Salvador', 'bra', 78, '#0055a4', '#e30613', 'stripes'],
  ['Botafogo', 'BOT', 'Rio de Janeiro', 'bra', 81, '#000000', '#ffffff', 'stripes'],
  ['Chapecoense', 'CHP', 'Chapecó', 'bra', 70, '#006633', '#ffffff', 'solid'],
  ['Corinthians', 'COR', 'São Paulo', 'bra', 79, '#ffffff', '#000000', 'solid'],
  ['Coritiba', 'CFB', 'Curitiba', 'bra', 70, '#006633', '#ffffff', 'stripes'],
  ['Cruzeiro', 'CRU', 'Belo Horizonte', 'bra', 81, '#0055a4', '#ffffff', 'solid'],
  ['Flamengo', 'FLA', 'Rio de Janeiro', 'bra', 84, '#e30613', '#000000', 'hoops'],
  ['Fluminense', 'FLU', 'Rio de Janeiro', 'bra', 79, '#7a1f3d', '#006633', 'stripes'],
  ['Grêmio', 'GRE', 'Porto Alegre', 'bra', 78, '#0055a4', '#000000', 'stripes'],
  ['Internacional', 'SCI', 'Porto Alegre', 'bra', 79, '#e30613', '#ffffff', 'solid'],
  ['Mirassol', 'MIR', 'Mirassol', 'bra', 72, '#ffd700', '#006633', 'solid'],
  ['Palmeiras', 'PAL', 'São Paulo', 'bra', 84, '#006633', '#ffffff', 'solid'],
  ['Red Bull Bragantino', 'RBB', 'Bragança Paulista', 'bra', 76, '#ffffff', '#e30613', 'solid'],
  ['Remo', 'REM', 'Belém', 'bra', 69, '#0055a4', '#ffffff', 'stripes'],
  ['Santos', 'SAN', 'Santos', 'bra', 77, '#ffffff', '#000000', 'solid'],
  ['São Paulo', 'SAO', 'São Paulo', 'bra', 79, '#ffffff', '#e30613', 'solid'],
  ['Vasco da Gama', 'VAS', 'Rio de Janeiro', 'bra', 77, '#000000', '#ffffff', 'sash'],
  ['Vitória', 'VIT', 'Salvador', 'bra', 74, '#e30613', '#000000', 'stripes'],
  // Argentina - Liga Profesional
  ['Aldosivi', 'ALD', 'Mar del Plata', 'arg', 68, '#ffd700', '#006633', 'stripes'],
  ['Argentinos Juniors', 'ARG', 'Buenos Aires', 'arg', 74, '#e30613', '#ffffff', 'solid'],
  ['Atlético Tucumán', 'ATU', 'Tucumán', 'arg', 72, '#6cabdd', '#ffffff', 'stripes'],
  ['Banfield', 'BAN', 'Banfield', 'arg', 72, '#006633', '#ffffff', 'stripes'],
  ['Barracas Central', 'BCE', 'Buenos Aires', 'arg', 70, '#e30613', '#ffffff', 'sash'],
  ['Belgrano', 'BEL', 'Córdoba', 'arg', 73, '#6cabdd', '#ffffff', 'stripes'],
  ['Boca Juniors', 'BOC', 'Buenos Aires', 'arg', 82, '#003893', '#ffd700', 'sash'],
  ['Central Córdoba', 'CCO', 'Santiago del Estero', 'arg', 70, '#000000', '#ffffff', 'stripes'],
  ['Defensa y Justicia', 'DYJ', 'Florencio Varela', 'arg', 73, '#006633', '#ffd700', 'solid'],
  ['Deportivo Riestra', 'RIE', 'Buenos Aires', 'arg', 69, '#000000', '#ffffff', 'stripes'],
  ['Estudiantes (LP)', 'EDL', 'La Plata', 'arg', 77, '#e30613', '#ffffff', 'stripes'],
  ['Estudiantes (RC)', 'ERC', 'Río Cuarto', 'arg', 68, '#6cabdd', '#ffffff', 'solid'],
  ['Gimnasia (LP)', 'GIM', 'La Plata', 'arg', 72, '#ffffff', '#0055a4', 'stripes'],
  ['Gimnasia (M)', 'GYM', 'Mendoza', 'arg', 68, '#000000', '#ffffff', 'solid'],
  ['Huracán', 'HUR', 'Buenos Aires', 'arg', 74, '#ffffff', '#e30613', 'solid'],
  ['Independiente', 'IND', 'Avellaneda', 'arg', 78, '#e30613', '#ffffff', 'solid'],
  ['Independiente Rivadavia', 'IRV', 'Mendoza', 'arg', 70, '#0055a4', '#ffffff', 'stripes'],
  ['Instituto', 'INS', 'Córdoba', 'arg', 71, '#e30613', '#ffffff', 'stripes'],
  ['Lanús', 'LAN', 'Lanús', 'arg', 75, '#7a1f3d', '#ffffff', 'solid'],
  ["Newell's Old Boys", 'NOB', 'Rosario', 'arg', 74, '#e30613', '#000000', 'halves'],
  ['Platense', 'PLA', 'Vicente López', 'arg', 71, '#7a1f3d', '#ffffff', 'solid'],
  ['Racing Club', 'RAC', 'Avellaneda', 'arg', 79, '#6cabdd', '#ffffff', 'stripes'],
  ['River Plate', 'RIV', 'Buenos Aires', 'arg', 83, '#ffffff', '#e30613', 'sash'],
  ['Rosario Central', 'ROS', 'Rosario', 'arg', 76, '#ffd700', '#0055a4', 'stripes'],
  ['San Lorenzo', 'SLO', 'Buenos Aires', 'arg', 74, '#0055a4', '#e30613', 'stripes'],
  ['Sarmiento', 'SAR', 'Junín', 'arg', 69, '#006633', '#ffffff', 'solid'],
  ['Talleres', 'TAL', 'Córdoba', 'arg', 76, '#ffffff', '#0055a4', 'stripes'],
  ['Tigre', 'TIG', 'Victoria', 'arg', 72, '#e30613', '#ffffff', 'solid'],
  ['Unión', 'UNI', 'Santa Fe', 'arg', 73, '#e30613', '#ffffff', 'stripes'],
  ['Vélez Sarsfield', 'VEL', 'Buenos Aires', 'arg', 78, '#ffffff', '#0055a4', 'sash'],
  // USA - MLS
  ['Atlanta United', 'ATL', 'Atlanta', 'usa', 76, '#a6192e', '#000000', 'stripes'],
  ['Austin FC', 'ATX', 'Austin', 'usa', 74, '#00b140', '#000000', 'solid'],
  ['CF Montréal', 'MTL', 'Montreal', 'usa', 73, '#0033a0', '#000000', 'stripes'],
  ['Charlotte FC', 'CLT', 'Charlotte', 'usa', 74, '#1a85ff', '#000000', 'solid'],
  ['Chicago Fire', 'CHF', 'Chicago', 'usa', 73, '#e30613', '#0055a4', 'solid'],
  ['Colorado Rapids', 'COL', 'Denver', 'usa', 73, '#960a2c', '#6cabdd', 'solid'],
  ['Columbus Crew', 'CLB', 'Columbus', 'usa', 78, '#ffd700', '#000000', 'solid'],
  ['D.C. United', 'DCU', 'Washington', 'usa', 73, '#000000', '#e30613', 'solid'],
  ['FC Cincinnati', 'CIN', 'Cincinnati', 'usa', 78, '#f05323', '#003087', 'solid'],
  ['FC Dallas', 'DAL', 'Frisco', 'usa', 73, '#e30613', '#0055a4', 'hoops'],
  ['Houston Dynamo', 'HOU', 'Houston', 'usa', 74, '#f58220', '#000000', 'solid'],
  ['Inter Miami', 'MIA', 'Miami', 'usa', 82, '#f7b5cd', '#000000', 'solid'],
  ['LA Galaxy', 'LAG', 'Los Angeles', 'usa', 77, '#ffffff', '#00245d', 'solid'],
  ['Los Angeles FC', 'LFC', 'Los Angeles', 'usa', 79, '#000000', '#c39e6d', 'solid'],
  ['Minnesota United', 'MIN', 'Saint Paul', 'usa', 74, '#8cd2f4', '#000000', 'solid'],
  ['Nashville SC', 'NSH', 'Nashville', 'usa', 74, '#ece83a', '#1f1646', 'solid'],
  ['New England Revolution', 'NE', 'Foxborough', 'usa', 73, '#002b5c', '#e30613', 'solid'],
  ['New York City FC', 'NYC', 'New York', 'usa', 76, '#6cabdd', '#000000', 'solid'],
  ['New York Red Bulls', 'RBNY', 'Harrison', 'usa', 76, '#ffffff', '#e30613', 'solid'],
  ['Orlando City', 'ORL', 'Orlando', 'usa', 75, '#5f259f', '#000000', 'solid'],
  ['Philadelphia Union', 'PHI', 'Chester', 'usa', 76, '#002b5c', '#c39e6d', 'solid'],
  ['Portland Timbers', 'PTL', 'Portland', 'usa', 75, '#006633', '#ffd700', 'sash'],
  ['Real Salt Lake', 'RSL', 'Sandy', 'usa', 74, '#b30838', '#ffd700', 'solid'],
  ['San Diego FC', 'SD', 'San Diego', 'usa', 75, '#0067b1', '#e30613', 'solid'],
  ['San Jose Earthquakes', 'SJ', 'San Jose', 'usa', 72, '#0067b1', '#000000', 'solid'],
  ['Seattle Sounders', 'SEA', 'Seattle', 'usa', 78, '#5d9741', '#0055a4', 'solid'],
  ['Sporting Kansas City', 'SKC', 'Kansas City', 'usa', 73, '#6cabdd', '#002b5c', 'stripes'],
  ['St. Louis City SC', 'STL', 'St. Louis', 'usa', 74, '#e30613', '#002b5c', 'solid'],
  ['Toronto FC', 'TFC', 'Toronto', 'usa', 73, '#e30613', '#000000', 'solid'],
  ['Vancouver Whitecaps', 'VAN', 'Vancouver', 'usa', 75, '#00245d', '#ffffff', 'stripes'],
  // Mexico - Liga MX
  ['América', 'AME', 'Mexico City', 'mex', 82, '#ffd700', '#0055a4', 'solid'],
  ['Atlante', 'ATN', 'Mexico City', 'mex', 70, '#0055a4', '#e30613', 'solid'],
  ['Atlas', 'ATS', 'Guadalajara', 'mex', 75, '#e30613', '#000000', 'stripes'],
  ['Atlético San Luis', 'ASL', 'San Luis Potosí', 'mex', 73, '#e30613', '#0055a4', 'solid'],
  ['Cruz Azul', 'CAZ', 'Mexico City', 'mex', 80, '#0055a4', '#ffffff', 'solid'],
  ['Guadalajara', 'CHI', 'Guadalajara', 'mex', 79, '#e30613', '#ffffff', 'sash'],
  ['Juárez', 'JUA', 'Ciudad Juárez', 'mex', 73, '#006633', '#000000', 'solid'],
  ['León', 'LEO', 'León', 'mex', 76, '#006633', '#ffffff', 'solid'],
  ['Monterrey', 'MTY', 'Monterrey', 'mex', 81, '#0055a4', '#ffffff', 'stripes'],
  ['Necaxa', 'NCX', 'Aguascalientes', 'mex', 73, '#e30613', '#ffffff', 'stripes'],
  ['Pachuca', 'PAC', 'Pachuca', 'mex', 78, '#0055a4', '#ffffff', 'stripes'],
  ['Puebla', 'PUE', 'Puebla', 'mex', 71, '#0055a4', '#ffffff', 'solid'],
  ['Pumas UNAM', 'PUM', 'Mexico City', 'mex', 77, '#ffd700', '#0055a4', 'solid'],
  ['Querétaro', 'QUE', 'Querétaro', 'mex', 71, '#000000', '#0055a4', 'stripes'],
  ['Santos Laguna', 'SLG', 'Torreón', 'mex', 74, '#006633', '#ffffff', 'solid'],
  ['Tigres UANL', 'TGR', 'Monterrey', 'mex', 81, '#ffd700', '#0055a4', 'stripes'],
  ['Tijuana', 'TIJ', 'Tijuana', 'mex', 75, '#e30613', '#000000', 'solid'],
  ['Toluca', 'TOL', 'Toluca', 'mex', 79, '#e30613', '#ffffff', 'solid'],
  // Saudi Arabia - Pro League
  ['Abha', 'ABH', 'Abha', 'ksa', 70, '#0055a4', '#ffffff', 'solid'],
  ['Al-Ahli', 'AHL', 'Jeddah', 'ksa', 81, '#006633', '#ffffff', 'stripes'],
  ['Al-Ettifaq', 'ETT', 'Dammam', 'ksa', 76, '#006633', '#ffffff', 'solid'],
  ['Al-Faisaly', 'FAI', 'Harmah', 'ksa', 70, '#0055a4', '#ffffff', 'solid'],
  ['Al-Fateh', 'FAT', 'Al-Mubarraz', 'ksa', 74, '#0055a4', '#ffffff', 'solid'],
  ['Al-Fayha', 'FAY', 'Majmaah', 'ksa', 71, '#e30613', '#ffffff', 'solid'],
  ['Al-Hazem', 'HAZ', 'Ar Rass', 'ksa', 69, '#0055a4', '#ffffff', 'solid'],
  ['Al-Hilal', 'HIL', 'Riyadh', 'ksa', 84, '#0055a4', '#ffffff', 'stripes'],
  ['Al-Ittihad', 'ITT', 'Jeddah', 'ksa', 82, '#000000', '#ffd700', 'stripes'],
  ['Al-Khaleej', 'KHA', 'Saihat', 'ksa', 72, '#006633', '#ffffff', 'solid'],
  ['Al-Kholood', 'KHO', 'Ar Rass', 'ksa', 69, '#e30613', '#ffffff', 'solid'],
  ['Al-Nassr', 'NAS', 'Riyadh', 'ksa', 83, '#ffd700', '#0055a4', 'solid'],
  ['Al-Qadsiah', 'QAD', 'Khobar', 'ksa', 78, '#ffd700', '#0055a4', 'solid'],
  ['Al-Riyadh', 'RIY', 'Riyadh', 'ksa', 72, '#e30613', '#ffffff', 'solid'],
  ['Al-Shabab', 'SHB', 'Riyadh', 'ksa', 77, '#ffffff', '#000000', 'stripes'],
  ['Al-Taawoun', 'TAA', 'Buraidah', 'ksa', 74, '#ffd700', '#0055a4', 'solid'],
  ['Diriyah', 'DIR', 'Diriyah', 'ksa', 68, '#e30613', '#000000', 'solid'],
  ['Neom', 'NEO', 'Tabuk', 'ksa', 76, '#0055a4', '#ffffff', 'solid'],
  // Turkey - Super Lig
  ['Alanyaspor', 'ALN', 'Alanya', 'tur', 73, '#f58220', '#006633', 'solid'],
  ['Amed', 'AMD', 'Diyarbakır', 'tur', 70, '#006633', '#e30613', 'stripes'],
  ['Başakşehir', 'BAS', 'Istanbul', 'tur', 76, '#f58220', '#0055a4', 'solid'],
  ['Beşiktaş', 'BES', 'Istanbul', 'tur', 80, '#000000', '#ffffff', 'stripes'],
  ['Çorum', 'CRM', 'Çorum', 'tur', 69, '#e30613', '#000000', 'solid'],
  ['Erzurumspor', 'ERZ', 'Erzurum', 'tur', 69, '#6cabdd', '#ffffff', 'stripes'],
  ['Eyüpspor', 'EYU', 'Istanbul', 'tur', 72, '#7a1f3d', '#ffffff', 'solid'],
  ['Fenerbahçe', 'FEN', 'Istanbul', 'tur', 82, '#ffd700', '#00245d', 'stripes'],
  ['Galatasaray', 'GAL', 'Istanbul', 'tur', 83, '#e30613', '#ffd700', 'halves'],
  ['Gaziantep', 'GAZ', 'Gaziantep', 'tur', 71, '#e30613', '#000000', 'solid'],
  ['Gençlerbirliği', 'GCR', 'Ankara', 'tur', 69, '#e30613', '#000000', 'stripes'],
  ['Göztepe', 'GOZ', 'Izmir', 'tur', 72, '#ffd700', '#e30613', 'solid'],
  ['Kasımpaşa', 'KAS', 'Istanbul', 'tur', 72, '#0055a4', '#ffffff', 'solid'],
  ['Kocaelispor', 'KOC', 'Izmit', 'tur', 70, '#006633', '#000000', 'solid'],
  ['Konyaspor', 'KON', 'Konya', 'tur', 74, '#006633', '#ffffff', 'solid'],
  ['Rizespor', 'RIZ', 'Rize', 'tur', 71, '#0055a4', '#e30613', 'stripes'],
  ['Samsunspor', 'SAM', 'Samsun', 'tur', 74, '#e30613', '#ffffff', 'solid'],
  ['Trabzonspor', 'TRA', 'Trabzon', 'tur', 79, '#7a1f3d', '#6cabdd', 'stripes'],
  // Belgium - Pro League
  ['Anderlecht', 'AND', 'Brussels', 'bel', 78, '#5f259f', '#ffffff', 'solid'],
  ['Antwerp', 'ANT', 'Antwerp', 'bel', 76, '#e30613', '#ffffff', 'solid'],
  ['Beveren', 'BEV', 'Beveren', 'bel', 69, '#ffd700', '#0055a4', 'stripes'],
  ['Cercle Brugge', 'CER', 'Bruges', 'bel', 73, '#006633', '#000000', 'stripes'],
  ['Charleroi', 'CHA', 'Charleroi', 'bel', 72, '#000000', '#ffffff', 'stripes'],
  ['Club Brugge', 'BRU', 'Bruges', 'bel', 81, '#0055a4', '#000000', 'stripes'],
  ['Genk', 'GNK', 'Genk', 'bel', 78, '#0055a4', '#ffffff', 'solid'],
  ['Gent', 'GNT', 'Ghent', 'bel', 77, '#0055a4', '#ffffff', 'stripes'],
  ['Kortrijk', 'KOR', 'Kortrijk', 'bel', 69, '#e30613', '#ffffff', 'solid'],
  ['La Louvière', 'LAL', 'La Louvière', 'bel', 68, '#000000', '#ffffff', 'solid'],
  ['Mechelen', 'MEC', 'Mechelen', 'bel', 71, '#ffd700', '#e30613', 'stripes'],
  ['OH Leuven', 'OHL', 'Leuven', 'bel', 71, '#ffffff', '#0055a4', 'solid'],
  ['Sint-Truiden', 'STV', 'Sint-Truiden', 'bel', 71, '#ffd700', '#0055a4', 'stripes'],
  ['Standard Liège', 'STA', 'Liège', 'bel', 75, '#e30613', '#ffffff', 'solid'],
  ['Westerlo', 'WES', 'Westerlo', 'bel', 70, '#0055a4', '#ffd700', 'stripes'],
  ['Zulte Waregem', 'ZUL', 'Waregem', 'bel', 69, '#e30613', '#006633', 'solid'],
  // Scotland - Premiership
  ['Aberdeen', 'ABE', 'Aberdeen', 'sco', 73, '#e30613', '#ffffff', 'solid'],
  ['Celtic', 'CEL', 'Glasgow', 'sco', 80, '#006633', '#ffffff', 'hoops'],
  ['Dundee', 'DEE', 'Dundee', 'sco', 70, '#00245d', '#ffffff', 'solid'],
  ['Dundee United', 'DUN', 'Dundee', 'sco', 71, '#f58220', '#000000', 'solid'],
  ['Falkirk', 'FAL', 'Falkirk', 'sco', 68, '#0055a4', '#e30613', 'stripes'],
  ['Hearts', 'HEA', 'Edinburgh', 'sco', 74, '#7a1f3d', '#ffffff', 'solid'],
  ['Hibernian', 'HIB', 'Edinburgh', 'sco', 72, '#006633', '#ffffff', 'solid'],
  ['Kilmarnock', 'KIL', 'Kilmarnock', 'sco', 70, '#0055a4', '#ffffff', 'stripes'],
  ['Motherwell', 'MOT', 'Motherwell', 'sco', 70, '#ffd700', '#7a1f3d', 'sash'],
  ['Rangers', 'RAN', 'Glasgow', 'sco', 79, '#0055a4', '#ffffff', 'solid'],
  ['St Johnstone', 'STJ', 'Perth', 'sco', 68, '#0055a4', '#ffffff', 'solid'],
  ['St Mirren', 'STM', 'Paisley', 'sco', 70, '#000000', '#ffffff', 'stripes'],
  // England - Championship
  ['Birmingham City', 'BIR', 'Birmingham', 'eng2', 74, '#0055a4', '#ffffff', 'solid'],
  ['Blackburn Rovers', 'BLA', 'Blackburn', 'eng2', 73, '#0055a4', '#ffffff', 'halves'],
  ['Bolton Wanderers', 'BWT', 'Bolton', 'eng2', 71, '#ffffff', '#0055a4', 'solid'],
  ['Bristol City', 'BRC', 'Bristol', 'eng2', 73, '#e30613', '#ffffff', 'solid'],
  ['Burnley', 'BUR', 'Burnley', 'eng2', 76, '#7a1f3d', '#6cabdd', 'solid'],
  ['Cardiff City', 'CAR', 'Cardiff', 'eng2', 72, '#0055a4', '#ffffff', 'solid'],
  ['Charlton Athletic', 'CHL', 'London', 'eng2', 71, '#e30613', '#ffffff', 'stripes'],
  ['Derby County', 'DER', 'Derby', 'eng2', 72, '#ffffff', '#000000', 'solid'],
  ['Lincoln City', 'LIN', 'Lincoln', 'eng2', 69, '#e30613', '#ffffff', 'stripes'],
  ['Middlesbrough', 'MID', 'Middlesbrough', 'eng2', 75, '#e30613', '#ffffff', 'solid'],
  ['Millwall', 'MLW', 'London', 'eng2', 72, '#00245d', '#ffffff', 'solid'],
  ['Norwich City', 'NOR', 'Norwich', 'eng2', 74, '#ffd700', '#006633', 'solid'],
  ['Portsmouth', 'POM', 'Portsmouth', 'eng2', 72, '#0055a4', '#ffffff', 'solid'],
  ['Preston North End', 'PRE', 'Preston', 'eng2', 71, '#ffffff', '#00245d', 'solid'],
  ['Queens Park Rangers', 'QPR', 'London', 'eng2', 72, '#0055a4', '#ffffff', 'hoops'],
  ['Sheffield United', 'SHU', 'Sheffield', 'eng2', 75, '#e30613', '#ffffff', 'stripes'],
  ['Southampton', 'SOU', 'Southampton', 'eng2', 75, '#e30613', '#ffffff', 'stripes'],
  ['Stoke City', 'STO', 'Stoke-on-Trent', 'eng2', 72, '#e30613', '#ffffff', 'stripes'],
  ['Swansea City', 'SWA', 'Swansea', 'eng2', 72, '#ffffff', '#000000', 'solid'],
  ['Watford', 'WAT', 'Watford', 'eng2', 73, '#ffd700', '#e30613', 'solid'],
  ['West Bromwich Albion', 'WBA', 'West Bromwich', 'eng2', 73, '#00245d', '#ffffff', 'stripes'],
  ['West Ham United', 'WHU', 'London', 'eng2', 77, '#7a1f3d', '#6cabdd', 'solid'],
  ['Wolverhampton Wanderers', 'WOL', 'Wolverhampton', 'eng2', 76, '#ffd700', '#000000', 'solid'],
  ['Wrexham', 'WRE', 'Wrexham', 'eng2', 71, '#e30613', '#ffffff', 'solid'],
];

// Name pools for made up player names. Each league has its own flavor.
const NAMES = {
  eng: {
    first: ['Alfie', 'Callum', 'Dexter', 'Ellis', 'Freddie', 'Grayson', 'Harvey', 'Isaac', 'Jenson', 'Kieran', 'Lewis', 'Mason', 'Nathan', 'Ollie', 'Preston', 'Reece', 'Sonny', 'Toby', 'Wesley', 'Zack', 'Arlo', 'Blake', 'Corey', 'Dylan'],
    last: ['Ashby', 'Barlow', 'Carter', 'Dawson', 'Ellery', 'Fenton', 'Grange', 'Harlow', 'Ingram', 'Jarvis', 'Kendal', 'Lawson', 'Marsden', 'Norton', 'Oakley', 'Parker', 'Quinlan', 'Radley', 'Sutton', 'Tanner', 'Upton', 'Vance', 'Ward', 'Yates'],
  },
  esp: {
    first: ['Álvaro', 'Bruno', 'Carlos', 'Diego', 'Emilio', 'Fernando', 'Gonzalo', 'Hugo', 'Iker', 'Javier', 'Lucas', 'Mateo', 'Nico', 'Óscar', 'Pablo', 'Raúl', 'Sergio', 'Tomás', 'Unai', 'Víctor', 'Adrián', 'Dani', 'Iván', 'Rubén'],
    last: ['Aranda', 'Bermejo', 'Campos', 'Delgado', 'Escobar', 'Fuentes', 'Gallego', 'Herrera', 'Iglesias', 'Jurado', 'Lozano', 'Molina', 'Nieto', 'Ortega', 'Pardo', 'Quintana', 'Ramos', 'Salas', 'Trujillo', 'Ureña', 'Valero', 'Zamora', 'Cano', 'Prieto'],
  },
  ita: {
    first: ['Alessandro', 'Andrea', 'Cristian', 'Davide', 'Emanuele', 'Fabio', 'Giacomo', 'Lorenzo', 'Marco', 'Matteo', 'Nicolò', 'Pietro', 'Riccardo', 'Simone', 'Tommaso', 'Vincenzo', 'Federico', 'Gabriele', 'Luca', 'Stefano', 'Dario', 'Enzo', 'Paolo', 'Rocco'],
    last: ['Baldini', 'Conti', 'De Luca', 'Esposito', 'Ferrari', 'Gallo', 'Lombardi', 'Mancini', 'Moretti', 'Neri', 'Orsini', 'Pellegrini', 'Ricci', 'Romano', 'Sartori', 'Testa', 'Valentini', 'Vitale', 'Zanetti', 'Barone', 'Costa', 'Fontana', 'Greco', 'Rizzo'],
  },
  ger: {
    first: ['Alexander', 'Bastian', 'Christoph', 'Dennis', 'Elias', 'Felix', 'Gregor', 'Hannes', 'Jonas', 'Kilian', 'Leon', 'Maximilian', 'Niklas', 'Oskar', 'Paul', 'Rafael', 'Sebastian', 'Tim', 'Valentin', 'Wendel', 'Anton', 'Emil', 'Jannik', 'Moritz'],
    last: ['Bauer', 'Brandt', 'Dietrich', 'Engel', 'Fischer', 'Gruber', 'Hartmann', 'Jäger', 'Keller', 'Krüger', 'Lang', 'Meyer', 'Neumann', 'Otto', 'Pfeiffer', 'Richter', 'Schmitt', 'Stein', 'Vogel', 'Wagner', 'Weber', 'Wolf', 'Ziegler', 'Krause'],
  },
  fra: {
    first: ['Antoine', 'Baptiste', 'Clément', 'Damien', 'Étienne', 'Florian', 'Gaspard', 'Hugo', 'Julien', 'Kylian', 'Léo', 'Mathis', 'Nolan', 'Olivier', 'Pierre', 'Quentin', 'Romain', 'Sébastien', 'Théo', 'Valentin', 'Adrien', 'Benoît', 'Cédric', 'Lucas'],
    last: ['Arnaud', 'Bertrand', 'Chevalier', 'Dubois', 'Fontaine', 'Garnier', 'Girard', 'Lacroix', 'Lambert', 'Marchand', 'Moreau', 'Perrin', 'Renard', 'Rousseau', 'Simon', 'Thibault', 'Vasseur', 'Vidal', 'Blanc', 'Caron', 'Dufour', 'Faure', 'Leroy', 'Mercier'],
  },
  por: {
    first: ['André', 'Bernardo', 'Diogo', 'Duarte', 'Fábio', 'Gonçalo', 'Henrique', 'João', 'Luís', 'Manuel', 'Nuno', 'Pedro', 'Rafael', 'Rúben', 'Tiago', 'Vasco', 'Afonso', 'Bruno', 'Daniel', 'Eduardo', 'Filipe', 'Gustavo', 'Miguel', 'Tomás'],
    last: ['Almeida', 'Barbosa', 'Cardoso', 'Correia', 'Cunha', 'Faria', 'Gomes', 'Lopes', 'Machado', 'Matos', 'Mendes', 'Monteiro', 'Nunes', 'Pereira', 'Pinheiro', 'Ramos', 'Rocha', 'Santos', 'Silva', 'Soares', 'Teixeira', 'Vieira', 'Amaral', 'Bastos'],
  },
  ned: {
    first: ['Bram', 'Cas', 'Daan', 'Erik', 'Finn', 'Gijs', 'Hidde', 'Jens', 'Kees', 'Lars', 'Mees', 'Niels', 'Owen', 'Pepijn', 'Ruben', 'Sem', 'Teun', 'Thijs', 'Wout', 'Yannick', 'Arjen', 'Bas', 'Coen', 'Dirk'],
    last: ['Bakker', 'Bos', 'De Boer', 'De Jong', 'De Vries', 'Dijkstra', 'Hendriks', 'Jansen', 'Kok', 'Kuiper', 'Meijer', 'Mulder', 'Peters', 'Post', 'Smit', 'Timmermans', 'Van Dam', 'Van Dijk', 'Van Leeuwen', 'Veenstra', 'Verhoeven', 'Visser', 'Willems', 'Zwart'],
  },
  bra: {
    first: ['André', 'Bruno', 'Caio', 'Danilo', 'Éder', 'Felipe', 'Gabriel', 'Heitor', 'Igor', 'João', 'Kaio', 'Lucas', 'Matheus', 'Nícolas', 'Otávio', 'Paulo', 'Rafael', 'Renan', 'Thiago', 'Vinícius', 'Wesley', 'Yuri', 'Davi', 'Murilo'],
    last: ['Alves', 'Barbosa', 'Cardoso', 'Costa', 'Dias', 'Ferreira', 'Fonseca', 'Gomes', 'Lima', 'Machado', 'Martins', 'Melo', 'Moraes', 'Nascimento', 'Oliveira', 'Pereira', 'Ribeiro', 'Rocha', 'Santana', 'Santos', 'Souza', 'Teixeira', 'Vieira', 'Xavier'],
  },
  arg: {
    first: ['Agustín', 'Bruno', 'Cristian', 'Diego', 'Ezequiel', 'Facundo', 'Gonzalo', 'Ignacio', 'Joaquín', 'Lautaro', 'Matías', 'Nahuel', 'Nicolás', 'Ramiro', 'Santiago', 'Tomás', 'Valentín', 'Franco', 'Gastón', 'Julián', 'Leandro', 'Manuel', 'Rodrigo', 'Thiago'],
    last: ['Acosta', 'Álvarez', 'Benítez', 'Cabrera', 'Cáceres', 'Castillo', 'Domínguez', 'Ferreyra', 'Giménez', 'González', 'Herrera', 'Ledesma', 'Molina', 'Ojeda', 'Paredes', 'Quiroga', 'Ramírez', 'Rojas', 'Sosa', 'Suárez', 'Torres', 'Vega', 'Zárate', 'Medina'],
  },
  usa: {
    first: ['Aiden', 'Brandon', 'Cameron', 'Dylan', 'Ethan', 'Gavin', 'Hunter', 'Isaiah', 'Jackson', 'Kyle', 'Landon', 'Mason', 'Noah', 'Owen', 'Parker', 'Ryan', 'Tyler', 'Wyatt', 'Zach', 'Cole', 'Drew', 'Jace', 'Logan', 'Trent'],
    last: ['Adams', 'Baker', 'Carter', 'Davis', 'Ellis', 'Foster', 'Grant', 'Hayes', 'Irwin', 'Johnson', 'Keller', 'Lawson', 'Mitchell', 'Nolan', 'Owens', 'Porter', 'Reed', 'Sanders', 'Turner', 'Walker', 'Wells', 'Young', 'Brooks', 'Hayden'],
  },
  mex: {
    first: ['Alejandro', 'Bruno', 'Carlos', 'Diego', 'Emiliano', 'Fernando', 'Gerardo', 'Héctor', 'Iván', 'Jesús', 'Luis', 'Mateo', 'Néstor', 'Omar', 'Pablo', 'Raúl', 'Santiago', 'Ulises', 'Víctor', 'Ángel', 'César', 'Erick', 'Jorge', 'Ricardo'],
    last: ['Aguilar', 'Bautista', 'Castillo', 'Chávez', 'Domínguez', 'Estrada', 'Flores', 'Guzmán', 'Hernández', 'Jiménez', 'Lozano', 'Márquez', 'Núñez', 'Ortiz', 'Pineda', 'Quintero', 'Ramírez', 'Salazar', 'Trejo', 'Valdez', 'Zúñiga', 'Cortés', 'Ibarra', 'Ríos'],
  },
  ksa: {
    first: ['Abdullah', 'Ahmed', 'Bandar', 'Faisal', 'Hamad', 'Ibrahim', 'Khalid', 'Majed', 'Nasser', 'Omar', 'Rakan', 'Salem', 'Tariq', 'Yasser', 'Ziyad', 'Fahad', 'Hassan', 'Jaber', 'Mansour', 'Rashed', 'Saud', 'Turki', 'Waleed', 'Yousef'],
    last: ['Al-Amri', 'Al-Dosari', 'Al-Ghamdi', 'Al-Harbi', 'Al-Juhani', 'Al-Khathlan', 'Al-Mutairi', 'Al-Otaibi', 'Al-Qahtani', 'Al-Rashidi', 'Al-Shehri', 'Al-Subaie', 'Al-Zahrani', 'Al-Anazi', 'Al-Balawi', 'Al-Faraj', 'Al-Hazmi', 'Al-Malki', 'Al-Najjar', 'Al-Sahli', 'Al-Tamimi', 'Al-Yami', 'Al-Zaid', 'Al-Shammari'],
  },
  tur: {
    first: ['Ahmet', 'Berk', 'Cem', 'Deniz', 'Emre', 'Furkan', 'Gökhan', 'Hakan', 'İbrahim', 'Kerem', 'Levent', 'Mert', 'Oğuz', 'Onur', 'Ömer', 'Serkan', 'Tolga', 'Umut', 'Yusuf', 'Alper', 'Burak', 'Can', 'Efe', 'Kaan'],
    last: ['Aydın', 'Arslan', 'Çelik', 'Demir', 'Doğan', 'Erdoğan', 'Güneş', 'Kaya', 'Koç', 'Kurt', 'Öztürk', 'Polat', 'Şahin', 'Sarı', 'Taş', 'Tekin', 'Turan', 'Uçar', 'Ünal', 'Yıldız', 'Yılmaz', 'Zengin', 'Aksoy', 'Bulut'],
  },
};

const GK_COLORS = ['#ff7a1a', '#2bd4c4', '#ffe14d', '#7b5cff', '#3ddc84', '#ff5fa2', '#4cc9f0', '#f472b6'];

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

function playersFor(name, league) {
  const pool = NAMES[league] || NAMES.eng;
  const rng = rngFor(hashStr(name));
  const out = [];
  const used = new Set();
  let guard = 0;
  while (out.length < 5 && guard++ < 200) {
    const f = pool.first[Math.floor(rng() * pool.first.length)];
    const l = pool.last[Math.floor(rng() * pool.last.length)];
    const full = `${f} ${l}`;
    if (used.has(full)) continue;
    used.add(full);
    out.push(full);
  }
  return out;
}

const LEAGUE_BY_ID = Object.fromEntries(LEAGUES.map((l) => [l.id, l]));

export const CLUBS = ROWS.map((r, i) => {
  const [name, short, city, league, ovr, primary, secondary, pattern] = r;
  const id = slug(name);
  const lg = LEAGUE_BY_ID[league];
  return {
    id,
    league,
    country: lg ? lg.country : '',
    name,
    short,
    city,
    crest: `c-${id}`,
    pattern: pattern || 'solid',
    colors: {
      primary,
      secondary,
      shorts: secondary,
      socks: primary,
      accent: secondary,
      gk: GK_COLORS[i % GK_COLORS.length],
      gk2: '#111827',
    },
    rating: {
      att: ovr + ((i * 7) % 3) - 1,
      mid: ovr + ((i * 11) % 3) - 1,
      def: ovr + ((i * 13) % 3) - 1,
    },
    players: playersFor(name, league),
  };
});

export function leagueById(id) {
  return LEAGUE_BY_ID[id] || null;
}

export function clubsInLeague(league) {
  return CLUBS.filter((c) => c.league === league);
}
