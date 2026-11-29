-- Lieux et décors propres à un projet
CREATE TABLE project_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_project_location_name UNIQUE (project_id, name),
    CONSTRAINT unique_project_location_id UNIQUE (project_id, id)
);

ALTER TABLE scenes ADD COLUMN location_id UUID;

INSERT INTO project_locations (project_id, name)
SELECT DISTINCT project_id, location
FROM scenes
WHERE BTRIM(location) <> ''
ON CONFLICT (project_id, name) DO NOTHING;

UPDATE scenes AS scene
SET location_id = project_location.id
FROM project_locations AS project_location
WHERE project_location.project_id = scene.project_id
  AND project_location.name = scene.location;

ALTER TABLE scenes
    ADD CONSTRAINT scenes_project_location_fk
    FOREIGN KEY (project_id, location_id)
    REFERENCES project_locations (project_id, id);

CREATE INDEX idx_project_locations_project ON project_locations(project_id);

CREATE TRIGGER update_project_locations_updated_at
    BEFORE UPDATE ON project_locations
    FOR EACH ROW EXECUTE PROCEDURE update_computed_at_column();