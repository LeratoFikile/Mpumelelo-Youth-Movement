
using System.Text.Json.Serialization;

namespace Mpumelelo.Api.Models;

public class Event
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public DateTime EventDate { get; set; }

    public string? Location { get; set; }

    [JsonIgnore]
    public byte[]? CoverImageData { get; set; }

    public string? CoverImageContentType { get; set; }

    public string? CoverImageFileName { get; set; }

    public bool HasCoverImage => CoverImageData is { Length: > 0 };

    public bool IsPublished { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
