package com.infosys.backend;

public class VoteVelocityDTO {

    private String date;
    private long voteCount;

    public VoteVelocityDTO() {
    }

    public VoteVelocityDTO(String date, long voteCount) {
        this.date = date;
        this.voteCount = voteCount;
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public long getVoteCount() {
        return voteCount;
    }

    public void setVoteCount(long voteCount) {
        this.voteCount = voteCount;
    }
}
