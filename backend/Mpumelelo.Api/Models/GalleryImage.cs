using System.Text.Json.Serialization;

namespace Mpumelelo.Api.Models;

public class GalleryImage
{
    public int Id { get; set; }

    public string Caption { get; set; } = string.Empty;

    [JsonIgnore]
    public byte[]? ImageData { get; set; }

    public string ContentType { get; set; } = string.Empty;

    public string FileName { get; set; } = string.Empty;

    public int? EventId { get; set; }

    public Event? Event { get; set; }

    public bool IsPublished { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public bool HasImage => ImageData is { Length: > 0 };
}
