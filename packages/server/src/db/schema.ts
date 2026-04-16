export const DDL_STATEMENTS: string[] = [
  // ── Node tables ──
  `CREATE TABLE Players (
    player_id    STRING(36) NOT NULL,
    username     STRING(100),
    email        STRING(255),
    region       STRING(50),
    account_tier STRING(20),
    created_at   TIMESTAMP,
  ) PRIMARY KEY (player_id)`,

  `CREATE TABLE Games (
    game_id      STRING(36) NOT NULL,
    title        STRING(200),
    genre        STRING(50),
    release_date DATE,
    version      STRING(20),
  ) PRIMARY KEY (game_id)`,

  `CREATE TABLE Platforms (
    platform_id STRING(36) NOT NULL,
    name        STRING(50),
  ) PRIMARY KEY (platform_id)`,

  `CREATE TABLE IssueCategories (
    category_id STRING(36) NOT NULL,
    name        STRING(100),
    description STRING(500),
  ) PRIMARY KEY (category_id)`,

  `CREATE TABLE Resolutions (
    resolution_id STRING(36) NOT NULL,
    type          STRING(50),
    description   STRING(MAX),
    success_rate  FLOAT64,
  ) PRIMARY KEY (resolution_id)`,

  `CREATE TABLE Tickets (
    ticket_id           STRING(36) NOT NULL,
    player_id           STRING(36) NOT NULL,
    game_id             STRING(36) NOT NULL,
    platform_id         STRING(36) NOT NULL,
    category_id         STRING(36),
    resolution_id       STRING(36),
    title               STRING(300),
    description         STRING(MAX),
    severity            STRING(20),
    status              STRING(20),
    sentiment_score     FLOAT64,
    created_at          TIMESTAMP,
    resolved_at         TIMESTAMP,
    description_embedding ARRAY<FLOAT64>,
  ) PRIMARY KEY (ticket_id)`,

  `CREATE TABLE Patches (
    patch_id     STRING(36) NOT NULL,
    game_id      STRING(36) NOT NULL,
    version      STRING(20),
    release_date DATE,
    changelog    STRING(MAX),
  ) PRIMARY KEY (patch_id)`,

  // ── Edge tables (junction) ──
  `CREATE TABLE PlayerGames (
    player_id    STRING(36) NOT NULL,
    game_id      STRING(36) NOT NULL,
    hours_played FLOAT64,
    last_played  TIMESTAMP,
  ) PRIMARY KEY (player_id, game_id)`,

  `CREATE TABLE GamePlatforms (
    game_id     STRING(36) NOT NULL,
    platform_id STRING(36) NOT NULL,
  ) PRIMARY KEY (game_id, platform_id)`,

  `CREATE TABLE PatchFixes (
    patch_id    STRING(36) NOT NULL,
    category_id STRING(36) NOT NULL,
  ) PRIMARY KEY (patch_id, category_id)`,

  // ── Property Graph ──
  `CREATE PROPERTY GRAPH SupportGraph
    NODE TABLES (
      Players, Games, Platforms, IssueCategories,
      Tickets, Resolutions, Patches
    )
    EDGE TABLES (
      PlayerGames
        SOURCE KEY (player_id) REFERENCES Players (player_id)
        DESTINATION KEY (game_id) REFERENCES Games (game_id),
      GamePlatforms
        SOURCE KEY (game_id) REFERENCES Games (game_id)
        DESTINATION KEY (platform_id) REFERENCES Platforms (platform_id),
      PatchFixes
        SOURCE KEY (patch_id) REFERENCES Patches (patch_id)
        DESTINATION KEY (category_id) REFERENCES IssueCategories (category_id),
      Tickets AS TicketPlayer
        SOURCE KEY (ticket_id) REFERENCES Tickets (ticket_id)
        DESTINATION KEY (player_id) REFERENCES Players (player_id),
      Tickets AS TicketGame
        SOURCE KEY (ticket_id) REFERENCES Tickets (ticket_id)
        DESTINATION KEY (game_id) REFERENCES Games (game_id),
      Tickets AS TicketPlatform
        SOURCE KEY (ticket_id) REFERENCES Tickets (ticket_id)
        DESTINATION KEY (platform_id) REFERENCES Platforms (platform_id),
      Tickets AS TicketCategory
        SOURCE KEY (ticket_id) REFERENCES Tickets (ticket_id)
        DESTINATION KEY (category_id) REFERENCES IssueCategories (category_id),
      Tickets AS TicketResolution
        SOURCE KEY (ticket_id) REFERENCES Tickets (ticket_id)
        DESTINATION KEY (resolution_id) REFERENCES Resolutions (resolution_id),
      Patches AS PatchGame
        SOURCE KEY (patch_id) REFERENCES Patches (patch_id)
        DESTINATION KEY (game_id) REFERENCES Games (game_id)
    )`,
];
